const LEVELS = {debug: 10, info: 20, warning: 30, error: 40};

export function createLogger(level = 'info') {
    const threshold = LEVELS[level] ?? LEVELS.info;
    const write = (name, args) => {
        if (LEVELS[name] < threshold) return;
        const line = `${new Date().toISOString()} ${name.toUpperCase()}`;
        (name === 'error' || name === 'warning' ? console.error : console.log)(line, ...args);
    };
    return {
        debug: (...args) => write('debug', args),
        info: (...args) => write('info', args),
        warning: (...args) => write('warning', args),
        error: (...args) => write('error', args),
    };
}
