import ActiveModel, { type AbstractEvents } from '#models/ActiveModel.js';
import Cache from '#utils/Cache.js';

export const ACTIVE_LIMIT = 120;

type SessionEvents = AbstractEvents & {
  'change:active': {},
  'change:connected': { data:{ newValue:boolean, oldValue:boolean } },
  'close': {},
};

export default class Session extends ActiveModel<SessionEvents> {
  protected static _cache: Cache<string, Session>;
  protected active: boolean;

  protected data: {
    id: string,
    clientMessageId: number,
    serverMessageId: number,
    lastSentMessageId: number,
    outbox: [],
    client: any,
    lastActiveAt: Date,
    connected: boolean,
  };

  constructor(data:Session['data']) {
    super();
    this.data = data;
    this.active = this.idle <= ACTIVE_LIMIT;
    return this;
  }

  static get cache() {
    return this._cache ??= new Cache('Session', { ttl:null });
  }
  static create(data:Session['data']) {
    return this.cache.set(data.id, new Session(data));
  }

  get id() {
    return this.data.id;
  }
  get clientMessageId() {
    return this.data.clientMessageId;
  }
  set clientMessageId(clientMessageId) {
    this.data.clientMessageId = clientMessageId;
  }
  get serverMessageId() {
    return this.data.serverMessageId;
  }
  set serverMessageId(serverMessageId) {
    this.data.serverMessageId = serverMessageId;
  }
  get lastSentMessageId() {
    return this.data.lastSentMessageId;
  }
  set lastSentMessageId(lastSentMessageId) {
    this.data.lastSentMessageId = lastSentMessageId;
  }
  get outbox() {
    return this.data.outbox;
  }
  get client() {
    return this.data.client;
  }
  set client(client) {
    this.data.client = client;
  }
  get idle() {
    return Math.floor((Date.now() - this.data.lastActiveAt.getTime()) / 1000);
  }
  set idle(idle) {
    this.data.lastActiveAt = new Date(Date.now() - idle * 1000);

    const active = idle <= ACTIVE_LIMIT;
    if (active === this.active) return;

    this.active = active;
    this.emit('change:active');
  }
  get lastActiveAt() {
    return this.data.lastActiveAt;
  }
  get connected() {
    return this.data.connected;
  }
  set connected(connected) {
    const oldConnected = this.data.connected;
    if (connected === oldConnected) return;

    this.data.connected = connected;
    this.emit('change:connected', { data:{ newValue:connected, oldValue:oldConnected } });
  }

  close() {
    this.emit('close');
  }
};
