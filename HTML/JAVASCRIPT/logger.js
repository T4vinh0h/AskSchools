(function () {
  const LOG_LEVELS = {
    ERROR: 0,
    WARN: 1,
    INFO: 2,
    DEBUG: 3
  };

  const LOG_COLORS = {
    ERROR: '#ff5f56',
    WARN: '#ffbd2e',
    INFO: '#27c93f',
    DEBUG: '#0a84ff'
  };

  class Logger {
    constructor() {
      this.level = LOG_LEVELS.INFO;
      this.logs = [];
      this.maxLogs = 1000;
      this.stats = {
        errors: 0,
        warnings: 0,
        infos: 0,
        debugs: 0,
        slowQueries: 0,
        actions: {}
      };
    }

    setLevel(level) {
      this.level = LOG_LEVELS[level] || LOG_LEVELS.INFO;
    }

    formatMessage(level, message, data = null) {
      const timestamp = new Date().toISOString();
      const prefix = `[${timestamp}] [${level}]`;
      let msg = `${prefix} ${message}`;
      if (data) {
        msg += ` ${JSON.stringify(data)}`;
      }
      return msg;
    }

    log(level, message, data = null) {
      const levelNum = LOG_LEVELS[level];
      if (levelNum > this.level) return;

      const formatted = this.formatMessage(level, message, data);

      // Console com cores
      const color = LOG_COLORS[level] || '#ffffff';
      console.log(`%c${formatted}`, `color: ${color}; font-weight: bold;`);

      // Armazenar log
      this.logs.push({
        level,
        message,
        data,
        timestamp: new Date().toISOString()
      });

      if (this.logs.length > this.maxLogs) {
        this.logs.shift();
      }

      // Atualizar estatísticas
      this.stats[level.toLowerCase() + 's'] = (this.stats[level.toLowerCase() + 's'] || 0) + 1;
    }

    error(message, data = null) {
      this.log('ERROR', message, data);
    }

    warn(message, data = null) {
      this.log('WARN', message, data);
    }

    info(message, data = null) {
      this.log('INFO', message, data);
    }

    debug(message, data = null) {
      this.log('DEBUG', message, data);
    }

    logSlowQuery(query, duration) {
      if (duration > 100) {
        this.stats.slowQueries++;
        this.warn(`Slow query detected (${duration}ms): ${query}`);
      }
    }

    logAction(module, action, details = null) {
      const key = `${module}:${action}`;
      this.stats.actions[key] = (this.stats.actions[key] || 0) + 1;
      this.info(`Action: ${module}.${action}`, details);
    }

    getLogs(level = null, limit = 100) {
      let logs = [...this.logs];
      if (level) {
        logs = logs.filter(l => l.level === level);
      }
      return logs.slice(-limit);
    }

    getStats() {
      return { ...this.stats };
    }

    clear() {
      this.logs = [];
    }
  }

  // Instância global
  const logger = new Logger();

  // Interceptar erros não tratados
  window.addEventListener('error', (event) => {
    logger.error('Uncaught error', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    logger.error('Unhandled promise rejection', {
      reason: event.reason?.message || event.reason
    });
  });

  // Monitorar performance
  if (window.performance && window.performance.getEntriesByType) {
    setInterval(() => {
      const entries = window.performance.getEntriesByType('navigation');
      if (entries.length > 0) {
        const nav = entries[0];
        logger.info('Page load performance', {
          domContentLoaded: Math.round(nav.domContentLoadedEventEnd - nav.domContentLoadedEventStart),
          loadComplete: Math.round(nav.loadEventEnd - nav.loadEventStart),
          totalTime: Math.round(nav.loadEventEnd - nav.fetchStart)
        });
      }
    }, 60000); // A cada minuto
  }

  window.logger = logger;
})();
