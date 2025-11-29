const fs = require('fs');
const path = require('path');
const os = require('os');
const chalk = require('chalk');

class ConfigManager {
  constructor() {
    this.configDir = path.join(os.homedir(), '.feedback-resolver');
    this.configFile = path.join(this.configDir, 'config.json');
    this.defaultConfig = {
      version: '1.0.0',
      llm: {
        provider: null,
        model: null,
        apiKeyEnvVar: null,
        configured: false
      },
      output: {
        mode: 'file',
        slack: {
          webhookUrl: null
        },
        file: {
          path: path.join(os.homedir(), 'Documents', 'feedback-reports'),
          format: 'markdown'
        }
      },
      gmail: {
        mcpServerInstalled: false,
        authenticated: false
      },
      analysis: {
        defaultDays: 7,
        maxEmails: 50,
        replyThreshold: 'medium'
      }
    };
  }

  // Ensure config directory exists
  ensureConfigDir() {
    if (!fs.existsSync(this.configDir)) {
      fs.mkdirSync(this.configDir, { recursive: true });
    }
  }

  // Load configuration
  load() {
    try {
      this.ensureConfigDir();
      if (!fs.existsSync(this.configFile)) {
        return { ...this.defaultConfig };
      }
      
      const configData = fs.readFileSync(this.configFile, 'utf8');
      const config = JSON.parse(configData);
      
      // Merge with defaults to ensure all keys exist
      return this.mergeWithDefaults(config);
    } catch (error) {
      console.warn(chalk.yellow('⚠️  Failed to load config, using defaults:'), error.message);
      return { ...this.defaultConfig };
    }
  }

  // Merge loaded config with defaults
  mergeWithDefaults(loadedConfig) {
    return {
      ...this.defaultConfig,
      ...loadedConfig,
      llm: { ...this.defaultConfig.llm, ...loadedConfig.llm },
      output: { 
        ...this.defaultConfig.output, 
        ...loadedConfig.output,
        slack: { ...this.defaultConfig.output.slack, ...loadedConfig.output?.slack },
        file: { ...this.defaultConfig.output.file, ...loadedConfig.output?.file }
      },
      gmail: { ...this.defaultConfig.gmail, ...loadedConfig.gmail },
      analysis: { ...this.defaultConfig.analysis, ...loadedConfig.analysis }
    };
  }

  // Save configuration
  save(config) {
    try {
      this.ensureConfigDir();
      fs.writeFileSync(this.configFile, JSON.stringify(config, null, 2));
      return true;
    } catch (error) {
      throw new Error(`Failed to save configuration: ${error.message}`);
    }
  }

  // Update specific configuration section
  update(section, data) {
    const config = this.load();
    if (section in config) {
      config[section] = { ...config[section], ...data };
    } else {
      config[section] = data;
    }
    this.save(config);
    return config;
  }

  // Reset configuration
  reset() {
    try {
      if (fs.existsSync(this.configFile)) {
        fs.unlinkSync(this.configFile);
      }
      return true;
    } catch (error) {
      throw new Error(`Failed to reset configuration: ${error.message}`);
    }
  }

  // Validate configuration
  validate() {
    const config = this.load();
    const issues = [];

    // Check LLM provider configuration
    if (!config.llm.provider) {
      issues.push('LLM provider not configured. Run: feedback-resolver provider --name <provider>');
    } else if (!config.llm.apiKeyEnvVar) {
      issues.push('LLM API key environment variable not set');
    } else if (!process.env[config.llm.apiKeyEnvVar]) {
      issues.push(`Environment variable ${config.llm.apiKeyEnvVar} is not set. Run: export ${config.llm.apiKeyEnvVar}=your_api_key`);
    }

    // Check output configuration
    if (config.output.mode === 'slack' && !config.output.slack.webhookUrl) {
      issues.push('Slack webhook URL not configured. Run: feedback-resolver setup slack --webhook <url>');
    }
    
    if (config.output.mode === 'file' && !fs.existsSync(config.output.file.path)) {
      try {
        fs.mkdirSync(config.output.file.path, { recursive: true });
      } catch (error) {
        issues.push(`Cannot create file output directory: ${config.output.file.path}`);
      }
    }

    return {
      valid: issues.length === 0,
      issues,
      config
    };
  }

  // Get provider-specific configurations
  getProviderConfig(provider) {
    const configs = {
      azure: {
        model: 'gpt-4',
        apiKeyEnvVar: 'AZURE_OPENAI_API_KEY',
        requiredEnvVars: ['AZURE_OPENAI_API_KEY', 'AZURE_OPENAI_ENDPOINT'],
        setupInstructions: [
          '1. Get your Azure OpenAI API key from Azure Portal',
          '2. Set environment variables:',
          '   export AZURE_OPENAI_API_KEY=your_api_key',
          '   export AZURE_OPENAI_ENDPOINT=your_endpoint_url',
          '3. Optional: export AZURE_OPENAI_DEPLOYMENT_NAME=your_deployment'
        ]
      },
      openai: {
        model: 'gpt-4',
        apiKeyEnvVar: 'OPENAI_API_KEY',
        requiredEnvVars: ['OPENAI_API_KEY'],
        setupInstructions: [
          '1. Get your OpenAI API key from https://platform.openai.com/api-keys',
          '2. Set environment variable:',
          '   export OPENAI_API_KEY=your_api_key'
        ]
      },
      vertex: {
        model: 'gemini-pro',
        apiKeyEnvVar: 'GOOGLE_APPLICATION_CREDENTIALS',
        requiredEnvVars: ['GOOGLE_APPLICATION_CREDENTIALS'],
        setupInstructions: [
          '1. Set up Google Cloud Project and enable Vertex AI API',
          '2. Create service account and download JSON key file',
          '3. Set environment variable:',
          '   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json'
        ]
      }
    };

    return configs[provider] || null;
  }

  // Check if provider is properly configured
  isProviderConfigured(provider) {
    const providerConfig = this.getProviderConfig(provider);
    if (!providerConfig) return false;

    return providerConfig.requiredEnvVars.every(envVar => process.env[envVar]);
  }
}

module.exports = new ConfigManager();
