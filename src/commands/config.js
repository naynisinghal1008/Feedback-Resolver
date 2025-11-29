const chalk = require('chalk');
const configManager = require('../utils/config');

/**
 * Configuration Management Command
 */
async function handleConfigCommand(options) {
  
  if (options.show) {
    await showConfig();
  } else if (options.reset) {
    await resetConfig();
  } else if (options.validate) {
    await validateConfig();
  } else if (options.edit) {
    await editConfig();
  } else {
    // Default: show config
    await showConfig();
  }
}

/**
 * Show current configuration
 */
async function showConfig() {
  console.log(chalk.blue('📋 Current Configuration\n'));
  
  const config = configManager.load();
  
  // LLM Provider
  console.log(chalk.yellow('🤖 LLM Provider:'));
  if (config.llm.provider) {
    console.log(`   Provider: ${chalk.green(config.llm.provider)}`);
    console.log(`   Model: ${chalk.green(config.llm.model)}`);
    console.log(`   API Key Env: ${chalk.green(config.llm.apiKeyEnvVar)}`);
    console.log(`   Configured: ${config.llm.configured ? chalk.green('✅ Yes') : chalk.red('❌ No')}`);
    
    // Check if environment variable is set
    const envVarSet = process.env[config.llm.apiKeyEnvVar];
    console.log(`   Env Variable Set: ${envVarSet ? chalk.green('✅ Yes') : chalk.red('❌ No')}`);
  } else {
    console.log(`   ${chalk.red('❌ Not configured')}`);
  }

  // Output Configuration
  console.log(chalk.yellow('\n📤 Output:'));
  console.log(`   Mode: ${chalk.green(config.output.mode)}`);
  
  if (config.output.mode === 'slack') {
    const webhook = config.output.slack.webhookUrl;
    console.log(`   Webhook: ${webhook ? chalk.green(webhook.substring(0, 50) + '...') : chalk.red('❌ Not set')}`);
  } else {
    console.log(`   File Path: ${chalk.green(config.output.file.path)}`);
    console.log(`   Format: ${chalk.green(config.output.file.format)}`);
  }

  // Gmail Configuration
  console.log(chalk.yellow('\n📧 Gmail:'));
  console.log(`   MCP Server Installed: ${config.gmail.mcpServerInstalled ? chalk.green('✅ Yes') : chalk.red('❌ No')}`);
  console.log(`   Authenticated: ${config.gmail.authenticated ? chalk.green('✅ Yes') : chalk.red('❌ No')}`);

  // Analysis Settings
  console.log(chalk.yellow('\n🔍 Analysis:'));
  console.log(`   Default Days: ${chalk.green(config.analysis.defaultDays)}`);
  console.log(`   Max Emails: ${chalk.green(config.analysis.maxEmails)}`);
  console.log(`   Reply Threshold: ${chalk.green(config.analysis.replyThreshold)}`);

  console.log(chalk.gray(`\nConfig file: ${configManager.configFile}\n`));
}

/**
 * Reset configuration
 */
async function resetConfig() {
  const inquirer = require('inquirer');
  
  const { confirm } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirm',
    message: 'Are you sure you want to reset all configuration?',
    default: false
  }]);

  if (confirm) {
    configManager.reset();
    console.log(chalk.green('✅ Configuration reset successfully'));
    console.log(chalk.cyan('\n🚀 Next steps:'));
    console.log('   1. Set up provider: feedback-resolver provider --name <provider>');
    console.log('   2. Set up output: feedback-resolver setup <slack|file>');
  } else {
    console.log(chalk.gray('Configuration reset cancelled'));
  }
}

/**
 * Validate current configuration
 */
async function validateConfig() {
  console.log(chalk.blue('🔍 Validating Configuration...\n'));
  
  const validation = configManager.validate();
  
  if (validation.valid) {
    console.log(chalk.green('✅ Configuration is valid and ready to use!'));
    
    // Show summary
    console.log(chalk.cyan('\n📋 Setup Summary:'));
    console.log(`   🤖 Provider: ${validation.config.llm.provider}`);
    console.log(`   📤 Output: ${validation.config.output.mode}`);
    console.log(`   📧 Ready to scan emails: feedback-resolver scan <email> --days 7`);
    
  } else {
    console.log(chalk.red('❌ Configuration has issues:\n'));
    
    validation.issues.forEach((issue, index) => {
      console.log(`   ${index + 1}. ${chalk.yellow(issue)}`);
    });
    
    console.log(chalk.cyan('\n🚀 Fix these issues and run validation again'));
  }
}

/**
 * Edit configuration file
 */
async function editConfig() {
  const { spawn } = require('child_process');
  const editor = process.env.EDITOR || 'nano';
  
  console.log(chalk.blue(`📝 Opening config file with ${editor}...\n`));
  console.log(chalk.gray(`File: ${configManager.configFile}`));
  
  const child = spawn(editor, [configManager.configFile], { 
    stdio: 'inherit' 
  });
  
  child.on('exit', (code) => {
    if (code === 0) {
      console.log(chalk.green('\n✅ Configuration file saved'));
      console.log(chalk.cyan('💡 Run: feedback-resolver config --validate to check your changes'));
    } else {
      console.log(chalk.red('\n❌ Editor exited with error'));
    }
  });
  
  child.on('error', (err) => {
    console.error(chalk.red('❌ Failed to open editor:'), err.message);
    console.log(chalk.yellow('💡 Try setting EDITOR environment variable:'));
    console.log('   export EDITOR=code  # for VS Code');
    console.log('   export EDITOR=vim   # for Vim');
  });
}

module.exports = {
  handleConfigCommand
};
