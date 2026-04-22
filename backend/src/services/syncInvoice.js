import axios from "axios";

const SAGE_API_URL = "https://resellers.accounting.sageone.co.za/api/2.0.0/";
const SAGE_API_KEY = "8C399659-628C-4EB2-A5D1-B76637E2B7F8";
const SAGE_USERNAME = "dev@codezap.co.za";

export async function syncInvoice(order) {
  try {
    const payload = {
      type: "SalesInvoice",
      contact: { email: order.customer.email, name: order.customer.name },
      invoice_lines: order.items.map((item) => ({
        description: item.name,
        quantity: item.qty,
        unit_price: item.price,
      })),
      date: new Date().toISOString().split("T")[0],
      reference: `Order-${order.id}`,
    };

    const res = await axios.post(`${SAGE_API_URL}sales_invoices`, payload, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${SAGE_USERNAME}:${SAGE_API_KEY}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
    });

    console.log("Sage invoice created:", res.data);
    return res.data;
  } catch (error) {
    console.error(
      "Error syncing with Sage:",
      error.response?.data || error.message,
    );
    return null;
  }
}
