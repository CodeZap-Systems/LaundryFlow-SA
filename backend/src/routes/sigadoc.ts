import express, { Request, Response } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../client/prisma";
import notificationService from "../services/notificationService";
import { authMiddleware } from "../middleware/auth";

const router = express.Router();

const OTP_TTL_MINUTES = 15;
const SIGNING_TOKEN_MINUTES = 30;
const APP_URL = process.env.APP_URL || "http://localhost:3000";
const SIGNING_SECRET = process.env.JWT_SECRET || "sigadoc-dev-secret-change-me";

type AuthenticatedRequest = Request & {
  user?: {
    id?: string;
    userId?: string;
    sub?: string;
    role?: string;
  };
};

async function resolveBusinessIdFromRequest(
  req: AuthenticatedRequest,
): Promise<string | null> {
  const userId = req.user?.id || req.user?.userId || req.user?.sub;
  if (!userId) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      businesses: {
        select: { id: true },
        take: 1,
      },
    },
  });

  return user?.businesses?.[0]?.id || null;
}

const createSignerSchema = z
  .object({
    name: z.string().min(2).max(120),
    email: z.string().email().optional(),
    phone: z
      .string()
      .regex(/^\+27\d{9}$/)
      .optional(),
    role: z.enum(["initiator", "witness", "recipient", "driver"]),
    channel: z.enum(["whatsapp", "email"]),
    orderIndex: z.number().int().min(0).optional(),
  })
  .superRefine((value, ctx) => {
    const hasEmail = Boolean(value.email);
    const hasPhone = Boolean(value.phone);

    if (!hasEmail && !hasPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Each signer requires either an email address or a phone number",
        path: ["email"],
      });
    }

    if (value.channel === "email" && !hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email channel requires a valid email address",
        path: ["email"],
      });
    }

    if (value.channel === "whatsapp" && !hasPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "WhatsApp channel requires a valid +27 phone number",
        path: ["phone"],
      });
    }
  });

const createDocumentSchema = z.object({
  title: z.string().min(3).max(200),
  type: z.enum(["personal_witness", "delivery_note"]),
  signers: z.array(createSignerSchema).min(1).max(4),
  originalPdfUrl: z.string().url().optional(),
  metadata: z.record(z.unknown()).optional(),
  deliveryNote: z
    .object({
      deliveryNumber: z.string().min(3).max(64),
      supplierName: z.string().optional(),
      supplierAddress: z.string().optional(),
      recipientName: z.string().optional(),
      recipientAddress: z.string().optional(),
      deliveryDate: z.string().optional(),
      items: z.array(z.record(z.unknown())).optional(),
      vehicleReg: z.string().optional(),
      driverName: z.string().optional(),
      notes: z.string().optional(),
    })
    .optional(),
});

const verifyOtpSchema = z.object({ otp: z.string().regex(/^\d{6}$/) });
const verifyContactOtpSchema = z
  .object({
    documentId: z.string().min(1),
    otp: z.string().regex(/^\d{6}$/),
    email: z.string().email().optional(),
    phone: z
      .string()
      .regex(/^\+27\d{9}$/)
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.email && !value.phone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide either email or phone to verify",
        path: ["email"],
      });
    }
  });
const signSchema = z.object({
  signatureData: z.string().min(2),
  token: z.string().min(10),
});

function generateOtp(): string {
  return `${Math.floor(100000 + Math.random() * 900000)}`;
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function maskOtpForLog(otp: string): string {
  return `***${otp.slice(-2)}`;
}

async function audit(
  documentId: string,
  eventType: string,
  options?: {
    signerId?: string;
    description?: string;
    ipAddress?: string;
    userAgent?: string;
  },
) {
  await prisma.sigaDocAuditEvent.create({
    data: {
      documentId,
      signerId: options?.signerId,
      eventType,
      description: options?.description,
      ipAddress: options?.ipAddress,
      userAgent: options?.userAgent,
    },
  });
}

async function sendOtpToSigner(
  signer: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    channel: string;
  },
  otp: string,
  documentTitle: string,
) {
  if (signer.channel === "whatsapp" && signer.phone) {
    const text =
      `SigaDoc by CodeZap\n` +
      `You have been invited to sign: ${documentTitle}\n` +
      `Your verification code is: ${otp}\n` +
      `This code expires in 15 minutes.`;

    await notificationService.sendWhatsApp(signer.phone, text);
    return;
  }

  if (signer.channel === "email" && signer.email) {
    const html =
      `<h2>SigaDoc by CodeZap</h2>` +
      `<p>You have been invited to sign <strong>${documentTitle}</strong>.</p>` +
      `<p>Your OTP is: <strong>${otp}</strong></p>` +
      `<p>This code expires in 15 minutes.</p>`;

    await notificationService.sendEmail(
      signer.email,
      `SigaDoc OTP for ${documentTitle}`,
      html,
    );
    return;
  }

  throw new Error("Signer has no valid channel destination");
}

async function sendSigningLink(
  signer: {
    name: string;
    email: string | null;
    phone: string | null;
    channel: string;
  },
  documentTitle: string,
  signingUrl: string,
) {
  if (signer.channel === "whatsapp" && signer.phone) {
    await notificationService.sendWhatsApp(
      signer.phone,
      `Identity confirmed. Hi ${signer.name}, sign ${documentTitle}: ${signingUrl}`,
    );
    return;
  }

  if (signer.channel === "email" && signer.email) {
    await notificationService.sendEmail(
      signer.email,
      `Sign ${documentTitle}`,
      `<p>Hi ${signer.name},</p><p>Identity confirmed. Continue signing here:</p><p><a href="${signingUrl}">${signingUrl}</a></p>`,
    );
    return;
  }
}

async function generateSignedCertificatePdf(
  documentId: string,
): Promise<string> {
  const docData = await prisma.sigaDocDocument.findUnique({
    where: { id: documentId },
    include: {
      signers: { orderBy: { orderIndex: "asc" } },
    },
  });

  if (!docData) {
    throw new Error("Document not found for PDF generation");
  }

  const PDFDocument = require("pdfkit");
  const outDir = path.join(process.cwd(), "uploads", "sigadoc");
  fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, `${documentId}.pdf`);

  const pdf = new PDFDocument({ size: "A4", margin: 40 });
  const stream = fs.createWriteStream(filePath);
  pdf.pipe(stream);

  pdf.fontSize(22).fillColor("#1B4332").text("SigaDoc Signature Certificate");
  pdf.moveDown(0.5);
  pdf.fontSize(11).fillColor("black").text(`Document: ${docData.title}`);
  pdf.text(`Document ID: ${docData.id}`);
  pdf.text(`Completed At: ${new Date().toISOString()}`);

  const hash = crypto
    .createHash("sha256")
    .update(`${docData.id}:${docData.title}:${docData.createdAt.toISOString()}`)
    .digest("hex");

  pdf.moveDown(1);
  pdf.fontSize(12).fillColor("#1B4332").text("Signers");
  pdf.moveDown(0.3);
  docData.signers.forEach((signer, idx) => {
    pdf
      .fontSize(10)
      .fillColor("black")
      .text(
        `${idx + 1}. ${signer.name} | ${signer.role} | ${signer.channel} | ${
          signer.signedAt ? signer.signedAt.toISOString() : "not signed"
        } | ${signer.ipAddress || "n/a"}`,
      );
  });

  pdf.moveDown(1);
  pdf.fontSize(10).fillColor("#444").text(`SHA-256: ${hash}`);
  pdf.text("This document was digitally signed via SigaDoc by CodeZap.");

  pdf.end();

  await new Promise<void>((resolve, reject) => {
    stream.on("finish", () => resolve());
    stream.on("error", reject);
  });

  return filePath;
}

async function finalizeDocumentIfComplete(documentId: string) {
  const signers = await prisma.sigaDocSigner.findMany({
    where: { documentId },
    select: {
      status: true,
      name: true,
      phone: true,
      email: true,
      channel: true,
    },
  });

  if (signers.length === 0) {
    return;
  }

  const allSigned = signers.every((s) => s.status === "signed");
  if (!allSigned) {
    await prisma.sigaDocDocument.update({
      where: { id: documentId },
      data: { status: "partial" },
    });
    return;
  }

  const signedPdfUrl = await generateSignedCertificatePdf(documentId);

  await prisma.sigaDocDocument.update({
    where: { id: documentId },
    data: {
      status: "complete",
      completedAt: new Date(),
      signedPdfUrl,
    },
  });

  await audit(documentId, "completed", {
    description: "All signers completed. Final certificate generated.",
  });

  const doc = await prisma.sigaDocDocument.findUnique({
    where: { id: documentId },
  });
  if (!doc) return;

  for (const signer of signers) {
    if (signer.channel === "whatsapp" && signer.phone) {
      await notificationService.sendWhatsApp(
        signer.phone,
        `SigaDoc: ${doc.title} is complete. Download: ${APP_URL}/api/sigadoc/documents/${documentId}/download`,
      );
    } else if (signer.channel === "email" && signer.email) {
      await notificationService.sendEmail(
        signer.email,
        `SigaDoc complete: ${doc.title}`,
        `<p>The document is complete.</p><p><a href="${APP_URL}/api/sigadoc/documents/${documentId}/download">Download signed PDF</a></p>`,
      );
    }
  }
}

router.post(
  "/documents",
  authMiddleware,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = createDocumentSchema.parse(req.body);
      const businessId = await resolveBusinessIdFromRequest(req);

      if (!businessId) {
        return res.status(403).json({
          success: false,
          message: "No business linked to authenticated user",
        });
      }

      const created = await prisma.$transaction(async (tx) => {
        const document = await tx.sigaDocDocument.create({
          data: {
            businessId,
            title: parsed.title,
            type: parsed.type,
            status: "pending",
            originalPdfUrl: parsed.originalPdfUrl,
            metadata: parsed.metadata ? JSON.stringify(parsed.metadata) : null,
          },
        });

        const signerRows = await Promise.all(
          parsed.signers.map(async (signer, index) => {
            const otp = generateOtp();
            const otpExpiresAt = addMinutes(new Date(), OTP_TTL_MINUTES);

            const createdSigner = await tx.sigaDocSigner.create({
              data: {
                documentId: document.id,
                name: signer.name,
                email: signer.email,
                phone: signer.phone,
                role: signer.role,
                channel: signer.channel,
                status: "otp_sent",
                otpCode: otp,
                otpExpiresAt,
                orderIndex: signer.orderIndex ?? index,
              },
            });

            await tx.sigaDocAuditEvent.create({
              data: {
                documentId: document.id,
                signerId: createdSigner.id,
                eventType: "otp_sent",
                description: `OTP sent to ${createdSigner.name} (${maskOtpForLog(otp)})`,
              },
            });

            return { signer: createdSigner, otp };
          }),
        );

        await tx.sigaDocAuditEvent.create({
          data: {
            documentId: document.id,
            eventType: "document_created",
            description: `Created with ${signerRows.length} signer(s).`,
          },
        });

        if (parsed.type === "delivery_note" && parsed.deliveryNote) {
          await tx.sigaDocDeliveryNote.create({
            data: {
              documentId: document.id,
              deliveryNumber: parsed.deliveryNote.deliveryNumber,
              supplierName: parsed.deliveryNote.supplierName,
              supplierAddress: parsed.deliveryNote.supplierAddress,
              recipientName: parsed.deliveryNote.recipientName,
              recipientAddress: parsed.deliveryNote.recipientAddress,
              deliveryDate: parsed.deliveryNote.deliveryDate
                ? new Date(parsed.deliveryNote.deliveryDate)
                : null,
              items: parsed.deliveryNote.items
                ? JSON.stringify(parsed.deliveryNote.items)
                : null,
              vehicleReg: parsed.deliveryNote.vehicleReg,
              driverName: parsed.deliveryNote.driverName,
              notes: parsed.deliveryNote.notes,
            },
          });
        }

        return { document, signerRows };
      });

      await Promise.all(
        created.signerRows.map(({ signer, otp }) =>
          sendOtpToSigner(signer, otp, created.document.title),
        ),
      );

      return res.status(201).json({
        success: true,
        documentId: created.document.id,
        signers: created.signerRows.map(({ signer }) => ({
          id: signer.id,
          name: signer.name,
          status: signer.status,
          channel: signer.channel,
        })),
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to create document",
      });
    }
  },
);

router.get(
  "/documents/:id",
  authMiddleware,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const businessId = await resolveBusinessIdFromRequest(req);
      if (!businessId) {
        return res
          .status(403)
          .json({ success: false, message: "No business context" });
      }

      const { id } = req.params;

      const document = await prisma.sigaDocDocument.findFirst({
        where: { id, businessId },
        include: {
          signers: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              name: true,
              role: true,
              channel: true,
              status: true,
              signedAt: true,
              otpVerifiedAt: true,
              orderIndex: true,
            },
          },
          auditEvents: {
            orderBy: { createdAt: "desc" },
            take: 100,
          },
          deliveryNote: true,
        },
      });

      if (!document) {
        return res
          .status(404)
          .json({ success: false, message: "Document not found" });
      }

      return res.json({ success: true, document });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to fetch document",
      });
    }
  },
);

router.get(
  "/documents/:id/status",
  authMiddleware,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const businessId = await resolveBusinessIdFromRequest(req);
      if (!businessId) {
        return res
          .status(403)
          .json({ success: false, message: "No business context" });
      }

      const { id } = req.params;
      const document = await prisma.sigaDocDocument.findFirst({
        where: { id, businessId },
        select: {
          id: true,
          title: true,
          status: true,
          completedAt: true,
          signers: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              name: true,
              role: true,
              status: true,
              signedAt: true,
              channel: true,
            },
          },
        },
      });

      if (!document) {
        return res
          .status(404)
          .json({ success: false, message: "Document not found" });
      }

      return res.json({ success: true, status: document });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to fetch status",
      });
    }
  },
);

router.get("/signers/:signerId", async (req: Request, res: Response) => {
  try {
    const { signerId } = req.params;
    const signer = await prisma.sigaDocSigner.findUnique({
      where: { id: signerId },
      include: {
        document: {
          select: {
            id: true,
            title: true,
            type: true,
            status: true,
            createdAt: true,
            signers: {
              select: { name: true, status: true },
              orderBy: { orderIndex: "asc" },
            },
          },
        },
      },
    });

    if (!signer) {
      return res
        .status(404)
        .json({ success: false, message: "Signer not found" });
    }

    return res.json({
      success: true,
      signer: {
        id: signer.id,
        name: signer.name,
        status: signer.status,
        role: signer.role,
        channel: signer.channel,
        document: signer.document,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to load signer",
    });
  }
});

router.post(
  "/signers/:signerId/resend-otp",
  async (req: Request, res: Response) => {
    try {
      const { signerId } = req.params;
      const signer = await prisma.sigaDocSigner.findUnique({
        where: { id: signerId },
        include: { document: true },
      });

      if (!signer) {
        return res
          .status(404)
          .json({ success: false, message: "Signer not found" });
      }

      const otp = generateOtp();
      const otpExpiresAt = addMinutes(new Date(), OTP_TTL_MINUTES);

      await prisma.sigaDocSigner.update({
        where: { id: signer.id },
        data: {
          otpCode: otp,
          otpExpiresAt,
          status: "otp_sent",
        },
      });

      await sendOtpToSigner(signer, otp, signer.document.title);
      await audit(signer.documentId, "otp_sent", {
        signerId: signer.id,
        description: `OTP resent (${maskOtpForLog(otp)})`,
      });

      return res.json({ success: true, message: "OTP resent" });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to resend OTP",
      });
    }
  },
);

router.post(
  "/signers/:signerId/verify-otp",
  async (req: Request, res: Response) => {
    try {
      const { signerId } = req.params;
      const { otp } = verifyOtpSchema.parse(req.body);

      const signer = await prisma.sigaDocSigner.findUnique({
        where: { id: signerId },
        include: { document: true },
      });

      if (!signer) {
        return res
          .status(404)
          .json({ success: false, message: "Signer not found" });
      }

      if (!signer.otpCode || !signer.otpExpiresAt) {
        return res
          .status(400)
          .json({ success: false, message: "No active OTP" });
      }

      if (signer.otpCode !== otp) {
        return res.status(400).json({ success: false, message: "Invalid OTP" });
      }

      if (signer.otpExpiresAt.getTime() < Date.now()) {
        return res.status(400).json({ success: false, message: "OTP expired" });
      }

      const verifiedAt = new Date();
      await prisma.sigaDocSigner.update({
        where: { id: signer.id },
        data: {
          status: "otp_verified",
          otpVerifiedAt: verifiedAt,
        },
      });

      await audit(signer.documentId, "otp_verified", {
        signerId: signer.id,
        description: "Signer OTP verified.",
        ipAddress: req.ip,
        userAgent: req.get("user-agent") || undefined,
      });

      const token = jwt.sign(
        {
          signerId: signer.id,
          documentId: signer.documentId,
          type: "sigadoc_sign",
        },
        SIGNING_SECRET,
        { expiresIn: `${SIGNING_TOKEN_MINUTES}m` },
      );

      const signingUrl = `${APP_URL}/sigadoc/sign/${signer.id}?token=${encodeURIComponent(
        token,
      )}`;

      await sendSigningLink(signer, signer.document.title, signingUrl);

      return res.json({ success: true, token, signingUrl });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Failed OTP verification",
      });
    }
  },
);

router.post("/signers/verify-contact", async (req: Request, res: Response) => {
  try {
    const parsed = verifyContactOtpSchema.parse(req.body);

    const contactFilters: any[] = [];
    if (parsed.email) {
      contactFilters.push({
        email: {
          equals: parsed.email.trim(),
          mode: "insensitive",
        },
      });
    }
    if (parsed.phone) {
      contactFilters.push({ phone: parsed.phone.trim() });
    }

    const signer = await prisma.sigaDocSigner.findFirst({
      where: {
        documentId: parsed.documentId,
        otpCode: parsed.otp,
        OR: contactFilters,
      },
      include: { document: true },
    });

    if (!signer) {
      return res.status(404).json({
        success: false,
        message: "Signer not found for supplied contact + OTP",
      });
    }

    if (!signer.otpCode || !signer.otpExpiresAt) {
      return res.status(400).json({ success: false, message: "No active OTP" });
    }

    if (signer.otpExpiresAt.getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: "OTP expired" });
    }

    const verifiedAt = new Date();
    await prisma.sigaDocSigner.update({
      where: { id: signer.id },
      data: {
        status: "otp_verified",
        otpVerifiedAt: verifiedAt,
      },
    });

    await audit(signer.documentId, "otp_verified", {
      signerId: signer.id,
      description: "Signer OTP verified using email/phone.",
      ipAddress: req.ip,
      userAgent: req.get("user-agent") || undefined,
    });

    const token = jwt.sign(
      {
        signerId: signer.id,
        documentId: signer.documentId,
        type: "sigadoc_sign",
      },
      SIGNING_SECRET,
      { expiresIn: `${SIGNING_TOKEN_MINUTES}m` },
    );

    const signingUrl = `${APP_URL}/sigadoc/sign/${signer.id}?token=${encodeURIComponent(
      token,
    )}`;

    await sendSigningLink(signer, signer.document.title, signingUrl);

    return res.json({
      success: true,
      signerId: signer.id,
      token,
      signingUrl,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed contact OTP verification",
    });
  }
});

router.post("/signers/:signerId/sign", async (req: Request, res: Response) => {
  try {
    const { signerId } = req.params;
    const { signatureData, token } = signSchema.parse(req.body);

    const decoded = jwt.verify(token, SIGNING_SECRET) as {
      signerId: string;
      documentId: string;
      type: string;
    };

    if (decoded.type !== "sigadoc_sign" || decoded.signerId !== signerId) {
      return res
        .status(403)
        .json({ success: false, message: "Invalid signing token" });
    }

    const signer = await prisma.sigaDocSigner.findUnique({
      where: { id: signerId },
    });
    if (!signer) {
      return res
        .status(404)
        .json({ success: false, message: "Signer not found" });
    }

    if (signer.status === "signed") {
      return res.json({ success: true, message: "Already signed" });
    }

    await prisma.sigaDocSigner.update({
      where: { id: signer.id },
      data: {
        status: "signed",
        signatureData,
        signedAt: new Date(),
        ipAddress: req.ip,
        userAgent: req.get("user-agent") || null,
      },
    });

    await audit(signer.documentId, "signed", {
      signerId: signer.id,
      description: "Signer completed signature.",
      ipAddress: req.ip,
      userAgent: req.get("user-agent") || undefined,
    });

    await finalizeDocumentIfComplete(signer.documentId);

    const doc = await prisma.sigaDocDocument.findUnique({
      where: { id: signer.documentId },
      select: { status: true },
    });

    return res.json({
      success: true,
      documentStatus: doc?.status || "partial",
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to sign",
    });
  }
});

router.get(
  "/documents/:id/download",
  authMiddleware,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const businessId = await resolveBusinessIdFromRequest(req);
      if (!businessId) {
        return res
          .status(403)
          .json({ success: false, message: "No business context" });
      }

      const { id } = req.params;
      const doc = await prisma.sigaDocDocument.findFirst({
        where: { id, businessId },
        select: { signedPdfUrl: true, title: true },
      });

      if (!doc || !doc.signedPdfUrl) {
        return res.status(404).json({
          success: false,
          message: "Signed document not found",
        });
      }

      if (!fs.existsSync(doc.signedPdfUrl)) {
        return res.status(404).json({
          success: false,
          message: "Signed file path no longer exists",
        });
      }

      return res.download(
        doc.signedPdfUrl,
        `${doc.title.replace(/\s+/g, "_")}.pdf`,
      );
    } catch (error) {
      return res.status(500).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to download signed PDF",
      });
    }
  },
);

export default router;
