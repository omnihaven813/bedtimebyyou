import { EventEmitter } from 'events';

interface MockJob {
  id: string;
  data: any;
  status: 'waiting' | 'active' | 'completed' | 'failed';
  progress?: number;
  result?: any;
  error?: any;
  timestamp: number;
  attempts: number;
}

class MockRedis extends EventEmitter {
  private jobs: Map<string, MockJob> = new Map();
  private queues: Map<string, string[]> = new Map();
  private connected = true;
  
  constructor(options?: any) {
    super();
    console.log('📦 Using in-memory mock Redis for development');
    setTimeout(() => this.emit('connect'), 0);
  }
  
  async connect() {
    this.connected = true;
    this.emit('connect');
  }
  
  async disconnect() {
    this.connected = false;
    this.emit('close');
  }
  
  async ping() {
    return 'PONG';
  }
  
  async get(key: string) {
    return this.jobs.get(key);
  }
  
  async set(key: string, value: any) {
    if (typeof value === 'object') {
      this.jobs.set(key, value);
    }
    return 'OK';
  }
  
  async del(key: string) {
    this.jobs.delete(key);
    return 1;
  }
  
  async lpush(key: string, ...values: string[]) {
    if (!this.queues.has(key)) {
      this.queues.set(key, []);
    }
    const queue = this.queues.get(key)!;
    queue.unshift(...values);
    return queue.length;
  }
  
  async rpop(key: string) {
    const queue = this.queues.get(key);
    if (!queue || queue.length === 0) return null;
    return queue.pop();
  }
  
  async llen(key: string) {
    const queue = this.queues.get(key);
    return queue ? queue.length : 0;
  }
  
  async keys(pattern: string) {
    const allKeys = [...this.jobs.keys(), ...this.queues.keys()];
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    return allKeys.filter(key => regex.test(key));
  }
  
  async hset(key: string, field: string, value: any) {
    const obj = this.jobs.get(key) || {};
    obj[field] = value;
    this.jobs.set(key, obj);
    return 1;
  }
  
  async hget(key: string, field: string) {
    const obj = this.jobs.get(key);
    return obj ? obj[field] : null;
  }
  
  async hgetall(key: string) {
    return this.jobs.get(key) || {};
  }
  
  async exists(key: string) {
    return this.jobs.has(key) || this.queues.has(key) ? 1 : 0;
  }
  
  duplicate() {
    return new MockRedis();
  }
}

export default MockRedis;