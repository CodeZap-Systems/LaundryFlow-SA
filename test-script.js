#!/usr/bin/env node

/**
 * Quick Test Command Helper
 * Run this to get quick access to all test scripts
 * 
 * Usage:
 *   npm run test:quick         # Run all quick tests
 *   npm run test:booking       # Test booking flow
 *   npm run test:data          # Generate test data
 */

const { exec } = require('child_process');
const path = require('path');

const commands = {
  'test:data': {
    command: 'node test-data-for-qa.js',
    description: 'Generate QA test data (customers, orders, drivers, services)',
    cwd: 'backend',
  },
  'test:booking': {
    command: 'node test-booking-flow.js',
    description: 'Run end-to-end booking flow test',
    cwd: 'backend',
  },
  'test:checklist': {
    command: 'cat QA_TESTING_CHECKLIST.md',
    description: 'Display QA testing checklist',
    cwd: '.',
  },
  'test:guide': {
    command: 'cat TESTING_GUIDE_COMPLETE.md',
    description: 'Display complete testing guide',
    cwd: '.',
  },
};

// Script to run
const scriptName = process.argv[2] || 'help';

if (scriptName === 'help' || scriptName === '--help' || scriptName === '-h') {
  console.log('\n🧪 Zula MVP Testing Commands\n');
  console.log('Usage: npm run <script>\n');
  console.log('Available scripts:\n');
  
  Object.entries(commands).forEach(([name, info]) => {
    console.log(`  ${name.padEnd(20)} ${info.description}`);
  });
  
  console.log('\nQuick Test Workflow:');
  console.log('  1. npm run test:data');
  console.log('  2. npm run test:booking');
  console.log('  3. npm run test:checklist');
  console.log('  4. npm run test:guide\n');
  
  process.exit(0);
}

const cmdInfo = commands[scriptName];

if (!cmdInfo) {
  console.error(`❌ Unknown command: ${scriptName}`);
  console.log(`\nRun 'npm run test:help' for available commands`);
  process.exit(1);
}

// Execute command
console.log(`\n▶️  Running: ${cmdInfo.description}\n`);

const cwd = path.join(__dirname, cmdInfo.cwd);
const child = exec(cmdInfo.command, { cwd }, (error) => {
  if (error && error.code !== 0) {
    console.error(`\n❌ Command failed with exit code ${error.code}`);
    process.exit(error.code);
  }
});

// Stream output
child.stdout?.pipe(process.stdout);
child.stderr?.pipe(process.stderr);
child.on('close', (code) => {
  if (code === 0) {
    console.log('\n✅ Command completed successfully\n');
  }
  process.exit(code);
});
