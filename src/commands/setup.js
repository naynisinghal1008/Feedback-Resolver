const chalk = require('chalk');
const inquirer = require('inquirer');
const configManager = require('../utils/config');

/**
 * Setup LLM Provider Configuration
 */
async function setupProvider(options) {
  console.log(chalk.blue('🤖 Setting up LLM Provider Configuration\n'));

  let provider = options.name;

  // If reset option, clear provider config
  if (options.reset) {
    const config = configManager.load();
    config.llm = {
      provider: null,
      model: null,
      apiKeyEnvVar: null,
      configured: false
    };
    configManager.save(config);
    console.log(chalk.green('✅ Provider configuration reset successfully'));
    return;
  }

  // If no provider specified, prompt user to choose
  if (!provider) {
    const { selectedProvider } = await inquirer.prompt([{
      type: 'list',
      name: 'selectedProvider',
      message: 'Choose your LLM provider:',
      choices: [
        { name: 'Azure OpenAI (recommended for enterprise)', value: 'azure' },
        { name: 'OpenAI (ChatGPT)', value: 'openai' },
        { name: 'Google Vertex AI', value: 'vertex' }
      ]
    }]);
    provider = selectedProvider;
  }

  // Get provider-specific configuration
  const providerConfig = configManager.getProviderConfig(provider);
  if (!providerConfig) {
    throw new Error(`Unsupported provider: ${provider}. Supported: azure, openai, vertex`);
  }

  console.log(chalk.yellow(`\n📋 Setup instructions for ${provider.toUpperCase()}:\n`));
  providerConfig.setupInstructions.forEach(instruction => {
    console.log(`   ${instruction}`);
  });

  console.log(chalk.cyan('\n💡 After setting up environment variables, run:'));
  console.log(`   ${chalk.bold('feedback-resolver config --validate')}\n`);

  // Check if environment variables are already set
  const isConfigured = configManager.isProviderConfigured(provider);
  
  if (isConfigured) {
    console.log(chalk.green('✅ Environment variables are properly configured!'));
  } else {
    console.log(chalk.red('❌ Some environment variables are missing. Please set them up first.'));
    console.log(chalk.gray('   Run the export commands above, then validate with: feedback-resolver config --validate\n'));
  }

  // Save provider configuration
  const config = configManager.update('llm', {
    provider,
    model: providerConfig.model,
    apiKeyEnvVar: providerConfig.apiKeyEnvVar,
    configured: isConfigured
  });

  console.log(chalk.green(`✅ ${provider.toUpperCase()} provider configured successfully`));
  
  if (!isConfigured) {
    console.log(chalk.yellow('\n⚠️  Don\'t forget to set up your environment variables!'));
  }

  return config;
}

/**
 * Setup Output Configuration (Slack or File)
 */
async function setupOutput(mode, options) {
  console.log(chalk.blue(`📤 Setting up ${mode.toUpperCase()} output configuration\n`));

  const config = configManager.load();

  if (mode === 'slack') {
    let webhookUrl = options.webhook;

    if (!webhookUrl) {
      console.log(chalk.cyan('📋 To get your Slack webhook URL:'));
      console.log('   1. Go to https://api.slack.com/apps');
      console.log('   2. Create a new app or select existing one');
      console.log('   3. Go to "Incoming Webhooks" and activate them');
      console.log('   4. Create a webhook for your channel\n');

      const { inputWebhook } = await inquirer.prompt([{
        type: 'input',
        name: 'inputWebhook',
        message: 'Enter your Slack webhook URL:',
        validate: (input) => {
          if (!input || !input.startsWith('https://hooks.slack.com/')) {
            return 'Please enter a valid Slack webhook URL';
          }
          return true;
        }
      }]);
      webhookUrl = inputWebhook;
    }

    // Update configuration
    configManager.update('output', {
      mode: 'slack',
      slack: { webhookUrl }
    });

    console.log(chalk.green('✅ Slack output configured successfully'));
    console.log(chalk.gray(`   Webhook: ${webhookUrl.substring(0, 50)}...`));

  } else if (mode === 'file') {
    let outputPath = options.path;

    if (!outputPath) {
      const { inputPath } = await inquirer.prompt([{
        type: 'input',
        name: 'inputPath',
        message: 'Enter directory path for saving reports:',
        default: config.output.file.path,
        validate: (input) => {
          if (!input) return 'Please enter a valid directory path';
          return true;
        }
      }]);
      outputPath = inputPath;
    }

    // Expand ~ to home directory
    if (outputPath.startsWith('~')) {
      const os = require('os');
      outputPath = outputPath.replace('~', os.homedir());
    }

    // Create directory if it doesn't exist
    const fs = require('fs');
    const path = require('path');
    
    try {
      if (!fs.existsSync(outputPath)) {
        fs.mkdirSync(outputPath, { recursive: true });
        console.log(chalk.green(`📁 Created directory: ${outputPath}`));
      }
    } catch (error) {
      throw new Error(`Cannot create directory ${outputPath}: ${error.message}`);
    }

    // Update configuration
    configManager.update('output', {
      mode: 'file',
      file: { 
        path: outputPath,
        format: 'markdown'
      }
    });

    console.log(chalk.green('✅ File output configured successfully'));
    console.log(chalk.gray(`   Directory: ${outputPath}`));
    console.log(chalk.gray(`   Files will be saved as: FeedbackResolver{timestamp}.md`));

  } else {
    throw new Error(`Invalid output mode: ${mode}. Use 'slack' or 'file'`);
  }

  // Show next steps
  console.log(chalk.cyan('\n🚀 Next steps:'));
  console.log('   1. Set up your LLM provider: feedback-resolver provider --name <provider>');
  console.log('   2. Validate your setup: feedback-resolver config --validate');
  console.log('   3. Start analyzing emails: feedback-resolver scan <email> --days 7\n');
}

module.exports = {
  setupProvider,
  setupOutput
};
