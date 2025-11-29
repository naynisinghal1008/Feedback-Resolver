#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');
const { setupProvider } = require('../src/commands/setup');
const { scanEmails } = require('../src/commands/scan');
const { handleConfigCommand } = require('../src/commands/config');
const { version } = require('../package.json');

const program = new Command();

program
  .name('feedback-resolver')
  .description('AI-powered Gmail analysis and automated reply system')
  .version(version);

// Provider setup command
program
  .command('provider')
  .description('Setup LLM provider configuration')
  .option('--name <provider>', 'Provider name (azure, openai, vertex, etc.)')
  .option('--reset', 'Reset provider configuration')
  .action(async (options) => {
    try {
      await setupProvider(options);
    } catch (error) {
      console.error(chalk.red('❌ Provider setup failed:'), error.message);
      process.exit(1);
    }
  });

// Setup output configuration  
program
  .command('setup')
  .description('Setup output configuration (slack or file)')
  .argument('<mode>', 'Output mode: slack or file')
  .option('--webhook <url>', 'Slack webhook URL (for slack mode)')
  .option('--path <directory>', 'File output directory (for file mode)')
  .action(async (mode, options) => {
    try {
      const { setupOutput } = require('../src/commands/setup');
      await setupOutput(mode, options);
    } catch (error) {
      console.error(chalk.red('❌ Setup failed:'), error.message);
      process.exit(1);
    }
  });

// Email scanning and analysis
program
  .command('scan')
  .description('Analyze emails and generate replies')
  .argument('<target-email>', 'Target email address to analyze')
  .option('--days <number>', 'Number of days to analyze', '7')
  .option('--config <path>', 'Custom config file path')
  .option('--auto-approve', 'Automatically approve all suggested replies')
  .option('--dry-run', 'Analyze only, do not send replies')
  .action(async (targetEmail, options) => {
    try {
      await scanEmails(targetEmail, options);
    } catch (error) {
      console.error(chalk.red('❌ Email analysis failed:'), error.message);
      process.exit(1);
    }
  });

// Configuration management
program
  .command('config')
  .description('Manage configuration')
  .option('--show', 'Show current configuration')
  .option('--reset', 'Reset all configuration')
  .option('--validate', 'Validate current setup')
  .option('--edit', 'Edit configuration file')
  .action(async (options) => {
    try {
      await handleConfigCommand(options);
    } catch (error) {
      console.error(chalk.red('❌ Config operation failed:'), error.message);
      process.exit(1);
    }
  });

// Help and examples
program
  .addHelpText('after', `

Examples:
  $ feedback-resolver provider --name azure     Setup Azure OpenAI provider
  $ feedback-resolver setup slack --webhook https://hooks.slack.com/...
  $ feedback-resolver setup file --path ~/reports
  $ feedback-resolver scan support@company.com --days 7
  $ feedback-resolver scan sales@company.com --days 3 --dry-run
  $ feedback-resolver config --show

For more help: https://github.com/naynisinghal1008/Feedback-Resolver
`);

// Error handling
program.exitOverride();

try {
  program.parse();
} catch (err) {
  if (err.code !== 'commander.helpDisplayed') {
    console.error(chalk.red('❌ Error:'), err.message);
    process.exit(1);
  }
}

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
