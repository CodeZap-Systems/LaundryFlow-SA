/**
 * Post-build script: Copy .js source files from src/ to dist/
 * TypeScript only compiles .ts files; plain .js routes/services must be copied.
 */
const fs = require("fs");
const path = require("path");

const SRC_DIR = path.join(__dirname, "..", "src");
const DIST_DIR = path.join(__dirname, "..", "dist");

let copied = 0;
let skipped = 0;

function walkAndCopy(srcDir, distDir) {
  if (!fs.existsSync(srcDir)) return;

  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const distPath = path.join(distDir, entry.name);

    if (entry.isDirectory()) {
      walkAndCopy(srcPath, distPath);
    } else if (entry.isFile() && entry.name.endsWith(".js") &&
               !entry.name.endsWith(".d.js") &&
               !entry.name.endsWith(".test.js") &&
               !entry.name.endsWith(".spec.js")) {
      // Skip if there's a .ts counterpart (tsc already compiled it)
      const tsCounterpart = srcPath.replace(/\.js$/, ".ts");
      if (fs.existsSync(tsCounterpart)) {
        skipped++;
        continue;
      }

      // Copy .js source file to dist
      fs.mkdirSync(distDir, { recursive: true });
      fs.copyFileSync(srcPath, distPath);
      copied++;
    }
  }
}

walkAndCopy(SRC_DIR, DIST_DIR);
console.log(`✅ Copied ${copied} .js source files to dist/ (skipped ${skipped} with .ts counterparts)`);
