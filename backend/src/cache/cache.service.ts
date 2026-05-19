import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from '@aws-sdk/lib-dynamodb';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly tableName: string;
  private readonly docClient: DynamoDBDocumentClient | null;

  constructor(private readonly config: ConfigService) {
    this.tableName = this.config.get<string>('CACHE_TABLE', '');
    this.docClient = this.tableName
      ? DynamoDBDocumentClient.from(new DynamoDBClient({}))
      : null;
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.docClient) return null;
    try {
      const result = await this.docClient.send(
        new GetCommand({ TableName: this.tableName, Key: { pk: key } }),
      );
      const item = result.Item;
      if (!item || (item.ttl as number) < Math.floor(Date.now() / 1000)) {
        return null;
      }
      return JSON.parse(item.data as string) as T;
    } catch (err) {
      this.logger.warn(`Cache get failed: ${key}`, err);
      return null;
    }
  }

  async set(key: string, data: unknown, ttlSeconds = 3600): Promise<void> {
    if (!this.docClient) return;
    try {
      await this.docClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            pk: key,
            data: JSON.stringify(data),
            ttl: Math.floor(Date.now() / 1000) + ttlSeconds,
          },
        }),
      );
    } catch (err) {
      this.logger.warn(`Cache set failed: ${key}`, err);
    }
  }
}
