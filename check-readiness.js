#!/usr/bin/env node
/**
 * LaundryFlow MVP - Readiness Check
 * Runs diagnostic to show what's working and what needs fixing
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class ReadinessCheck {
  constructor() {
    this.checks = [];
    this.passed = 0;
    this.failed = 0;
    this.warnings = 0;
  }

  check(name, condition, message = '') {
    const status = condition ? '✅' : '❌';
    const icon = condition ? 'PASS' : 'FAIL';
    if (condition) this.passed++;
    else this.failed++;
    
    console.log(`${status} ${name.padEnd(40)} [${icon}]`);
    if (message && !condition) console.log(`   └─ ${message}`);
    
    this.checks.push({ name, passed: condition, message });
  }

  warn(name, message) {
    console.log(`⚠️  ${name.padEnd(40)} [WARN]`);
    console.log(`   └─ ${message}`);
    this.warnings++;
  }

  fileExists(filePath, name) {
    const exists = fs.existsSync(filePath);
    this.check(name, exists, exists ? '' : `Not found: ${filePath}`);
    return exists;
  }

  directoryExists(dirPath, name) {
    const exists = fs.existsSync(dirPath);
    this.check(name, exists, exists ? '' : `Not found: ${dirPath}`);
    return exists;
  }

  async run() {
    console.log('\n🔍 LaundryFlow MVP - Readiness Check');
    console.log('=====================================\n');

    try {
      // 1. Database Files
      console.log('📚 Database\n');
      this.fileExists('backend/prisma/schema.prisma', 'Prisma schema exists');
      this.directoryExists('backend/prisma/migrations', 'Migrations folder exists');
      this.fileExists('backend/seed.js', 'Seed file exists');

      // 2. Backend Files
      console.log('\n🖥️  Backend\n');
      this.fileExists('backend/package.json', 'Backend package.json');
      this.directoryExists('backend/src', 'Source folder exists');
      this.fileExists('backend/src/server.js', 'Server file exists');
      this.directoryExists('backend/src/routes', 'Routes folder exists');
      this.directoryExists('backend/src/controllers', 'Controllers folder exists');

      const routes = fs.readdirSync('backend/src/routes').length;
      this.check(`API routes (${routes} found)`, routes >= 5, routes >= 5 ? '' : 'Need at least 5 routes');

      // 3. Frontend Files
      console.log('\n🎨 Frontend\n');
      this.fileExists('frontend/package.json', 'Frontend package.json');
      this.directoryExists('frontend/app', 'App folder exists');
      this.fileExists('frontend/app/page.tsx', 'Home page exists');
      this.directoryExists('frontend/app/dashboard', 'Dashboard folder exists');
      this.directoryExists('frontend/app/orders', 'Orders folder exists');
      this.directoryExists('frontend/app/drivers', 'Drivers folder exists');

      const pages = fs.readdirSync('frontend/app').filter(f => 
        fs.statSync(path.join('frontend/app', f)).isDirectory()
      ).length;
      this.check(`Frontend pages (${pages} found)`, pages >= 5, pages >= 5 ? '' : 'Need at least 5 pages');

      // 4. Configuration
      console.log('\n⚙️  Configuration\n');
      const backendEnv = fs.existsSync('backend/.env');
      const frontendEnv = fs.existsSync('frontend/.env');
      this.check('Backend .env exists', backendEnv, backendEnv ? '' : 'Need to create backend/.env');
      this.check('Frontend .env exists', frontendEnv, frontendEnv ? '' : 'Need to create frontend/.env');

      // 5. Dependencies
      console.log('\n📦 Dependencies\n');
      try {
        const backendPkg = JSON.parse(fs.readFileSync('backend/package.json', 'utf-8'));
        this.check('Prisma installed', !!backendPkg.dependencies['@prisma/client'], 
          'Need: npm install @prisma/client');
        this.check('Express installed', !!backendPkg.dependencies['express'], 
          'Need: npm install express');
        this.check('JWT installed', !!backendPkg.dependencies['jsonwebtoken'], 
          'Need: npm install jsonwebtoken');
        this.check('BCrypt installed', !!backendPkg.dependencies['bcryptjs'], 
          'Need: npm install bcryptjs');
      } catch (e) {
        this.warn('Cannot read backend package.json', e.message);
      }

      try {
        const frontendPkg = JSON.parse(fs.readFileSync('frontend/package.json', 'utf-8'));
        this.check('Next.js installed', !!frontendPkg.dependencies['next'], 
          'Need: npm install next');
        this.check('React installed', !!frontendPkg.dependencies['react'], 
          'Need: npm install react');
        const hasAxios = !!frontendPkg.dependencies['axios'];
        if (hasAxios) this.check('Axios installed', true);
        else this.warn('Axios not installed', 'Will need for API calls: npm install axios');
      } catch (e) {
        this.warn('Cannot read frontend package.json', e.message);
      }

      // 6. Models
      console.log('\n📋 Database Models\n');
      const schemaContent = fs.readFileSync('backend/prisma/schema.prisma', 'utf-8');
      const models = (schemaContent.match(/^model\s+\w+/gm) || []).length;
      this.check(`Database models (${models} found)`, models >= 8, models >= 8 ? '' : 'Expected 8+ models');

      // 7. Scripts
      console.log('\n🚀 Run Scripts\n');
      const backendPkg = JSON.parse(fs.readFileSync('backend/package.json', 'utf-8'));
      this.check('Dev script configured', !!backendPkg.scripts.dev, 'Need: npm run dev');
      this.check('Start script configured', !!backendPkg.scripts.start, 'Need: npm start');

      // 8. Summary
      const totalChecks = this.passed + this.failed + this.warnings;
      const passRate = ((this.passed / (this.passed + this.failed)) * 100).toFixed(0);
      
      console.log('\n' + '='.repeat(60));
      console.log('\n📊 Summary:\n');
      console.log(`  ✅ Passed: ${this.passed}/${this.passed + this.failed}`);
      console.log(`  ❌ Failed: ${this.failed}/${this.passed + this.failed}`);
      console.log(`  ⚠️  Warnings: ${this.warnings}`);
      console.log(`  📈 Readiness: ${passRate}%`);

      if (this.failed === 0) {
        console.log(`\n🎉 READY FOR MVP LAUNCH!\n`);
        console.log('Next steps:');
        console.log('  1. cd backend && npm install');
        console.log('  2. npx prisma migrate deploy');
        console.log('  3. node seed.js');
        console.log('  4. npm run dev');
        console.log('  5. In another terminal: cd ../frontend && npm install && npm run dev');
      } else {
        console.log(`\n⚠️  ISSUES FOUND - Fix top priorities first\n`);
        console.log('Top priority fixes:');
        this.checks
          .filter(c => !c.passed)
          .slice(0, 3)
          .forEach(c => console.log(`  - ${c.name}: ${c.message}`));
      }

      console.log('\n' + '='.repeat(60) + '\n');

    } catch (error) {
      console.error('\n❌ Check failed:', error.message);
      process.exit(1);
    }
  }
}

// Run
const check = new ReadinessCheck();
check.run();
