import { Queue } from 'bullmq';

export const QUEUE_NAME = 'code-execution';

declare global {
    var codeQueue: Queue | undefined;
}

// Build-time route discovery should not connect to Redis. Unlike workers,
// producers must fail promptly when their broker is unavailable.
export function getCodeQueue() {
    return global.codeQueue ??= new Queue(QUEUE_NAME, {
        connection: {
            url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
            maxRetriesPerRequest: 1,
            connectTimeout: 3000,
        },
    });
}
