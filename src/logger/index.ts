import pino from "pino";

let logger: pino.Logger;

export function initLogger(level: string, logDir: string): pino.Logger {
  logger = pino({
    level,
    transport: {
      targets: [
        {
          target: "pino/file",
          level: "trace",
          options: { destination: `${logDir}/daemon.log`, mkdir: true },
        },
        {
          target: "pino-pretty",
          level: level,
          options: { colorize: true, translateTime: "SYS:HH:MM:ss" },
        },
      ],
    },
  });
  return logger;
}

export function getLogger(): pino.Logger {
  if (!logger) {
    logger = pino({ level: "info" });
  }
  return logger;
}
