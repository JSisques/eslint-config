import type { DrivingLayer } from './options.js';

/** Closed technology and protocol lists (DDD-21, DDD-22). Adding a value loosens a rule: `feat:`. */
export const BACKEND_PERSISTENCE = ['typeorm', 'prisma', 'mikro-orm', 'drizzle', 'kysely', 'knex', 'sequelize', 'mongoose'];

/** Browser storage; a frontend reaches its own backend through `infrastructure/api/` (DDD-22). */
export const FRONTEND_PERSISTENCE = ['local-storage', 'indexed-db'];

export const MESSAGING = [
  'kafka',
  'rabbitmq',
  'nats',
  'sqs',
  'sns',
  'google-pubsub',
  'azure-service-bus',
  'eventbridge',
  'bullmq',
  'redis-streams',
];

export const CACHE = ['redis', 'memcached', 'in-memory'];

export const STORAGE = ['s3', 'gcs', 'azure-blob', 'local'];

export const MAIL = ['smtp', 'ses', 'sendgrid', 'resend'];

export const TRANSPORT_PROTOCOLS = ['rest', 'graphql', 'grpc', 'mcp', 'websocket', 'sse', 'cli', 'cron', ...MESSAGING];

/** Persistence technologies of every configured driving layer side. */
export function persistenceList(drivingLayers: DrivingLayer[]): string[] {
  return [
    ...new Set(
      drivingLayers.flatMap((layer) => (layer === 'presentation' ? FRONTEND_PERSISTENCE : BACKEND_PERSISTENCE)),
    ),
  ];
}
