import * as fs from 'fs';
import * as path from 'path';
import { AllData, UserData, ShopItem, Lootbox, CustomShopItem, RoleShopItem, RotatingShopItem, RotatingShopStock, GuildData, RotatingShopConfig, ActiveEffect } from './types';

const DATA_FILE = path.join(__dirname, '../data/data.json');

export class DataManager {
  private data: AllData;
  private hasUnsavedChanges: boolean = false;

  constructor() {
    this.data = this.loadData();
  }

  private loadData(): AllData {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const rawData = fs.readFileSync(DATA_FILE, 'utf-8');
        const data = JSON.parse(rawData);
        if (!data.customShopItems) {
          data.customShopItems = [];
        }
        if (!data.roleShopItems) {
          data.roleShopItems = [];
        }
        if (!data.rotatingShopItems) {
          data.rotatingShopItems = [];
        }
        if (!data.rotatingShopStock) {
          data.rotatingShopStock = {};
        }
        if (!data.managers) {
          data.managers = {};
        }
        if (!data.bannedUsers) {
          data.bannedUsers = {};
        }
        if (!data.defaultItemOverrides) {
          data.defaultItemOverrides = {};
        }
        if (!data.coinflipEnabled) {
          data.coinflipEnabled = {};
        }
        if (!data.duelChallenges) {
          data.duelChallenges = [];
        }
        if (!data.tradeOffers) {
          data.tradeOffers = [];
        }
        if (!data.dailyQuests) {
          data.dailyQuests = {};
        }
        if (!data.achievements) {
          data.achievements = [];
        }
        if (!data.serverSettings) {
          data.serverSettings = {};
        }
        if (!data.chatSessions) {
          data.chatSessions = [];
        }
        if (!data.matchQueue) {
          data.matchQueue = {};
        }
        if (!data.dismeglePanels) {
          data.dismeglePanels = {};
        }
        if (!data.rotatingShopConfigs) {
          data.rotatingShopConfigs = {};
        }
        if (!data.activeEffects) {
          data.activeEffects = [];
        }
        return data;
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
    return { users: {}, lootboxes: [], customShopItems: [], roleShopItems: [], rotatingShopItems: [], rotatingShopStock: {}, managers: {}, bannedUsers: {}, defaultItemOverrides: {}, coinflipEnabled: {}, duelChallenges: [], faceoffChallenges: [], rpsChallenges: [], tradeOffers: [], dailyQuests: {}, achievements: [], serverSettings: {}, chatSessions: [], matchQueue: {}, dismeglePanels: {}, rotatingShopConfigs: {}, activeEffects: [] };
  }

  public saveData(): void {
    if (!this.hasUnsavedChanges) {
      return;
    }

    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2));
      this.hasUnsavedChanges = false;
      console.log('💾 Data saved successfully!');
    } catch (error) {
      console.error('❌ Error saving data:', error);
    }
  }

  private markDirty(): void {
    this.hasUnsavedChanges = true;
  }

  getUser(guildId: string, userId: string): UserData {
    if (!this.data.users[guildId]) {
      this.data.users[guildId] = {};
    }
    if (!this.data.users[guildId][userId]) {
      this.data.users[guildId][userId] = {
        userId,
        guildId,
        balance: 0,
        boost: 1,
        inventory: [],
        messageCount: 0,
        afkStartTime: undefined,
        purchasedItems: [],
        miningLevel: 1,
        activityStreak: 1
      };
      this.markDirty();
    }
    if (this.data.users[guildId][userId].messageCount === undefined) {
      this.data.users[guildId][userId].messageCount = 0;
    }
    if (!this.data.users[guildId][userId].purchasedItems) {
      this.data.users[guildId][userId].purchasedItems = [];
    }
    if (!this.data.users[guildId][userId].miningLevel) {
      this.data.users[guildId][userId].miningLevel = 1;
    }
    if (!this.data.users[guildId][userId].activityStreak) {
      this.data.users[guildId][userId].activityStreak = 1;
    }
    return this.data.users[guildId][userId];
  }

  getAllUsers(guildId: string): GuildData {
    if (!this.data.users[guildId]) {
      this.data.users[guildId] = {};
    }
    return this.data.users[guildId];
  }

  updateUser(guildId: string, userId: string, updates: Partial<UserData>): void {
    const user = this.getUser(guildId, userId);
    Object.assign(user, updates);
    this.markDirty();
  }

  addCurrency(guildId: string, userId: string, amount: number): void {
    const user = this.getUser(guildId, userId);
    const earnedAmount = Math.floor(amount * user.boost);
    user.balance += earnedAmount;
    this.markDirty();
  }

  addCurrencyRaw(guildId: string, userId: string, amount: number): void {
    const user = this.getUser(guildId, userId);
    user.balance += Math.floor(amount);
    this.markDirty();
  }

  removeCurrency(guildId: string, userId: string, amount: number): boolean {
    const user = this.getUser(guildId, userId);
    if (user.balance >= amount) {
      user.balance -= amount;
      this.markDirty();
      return true;
    }
    return false;
  }

  addToInventory(guildId: string, userId: string, item: string): void {
    const user = this.getUser(guildId, userId);
    user.inventory.push(item);
    this.markDirty();
  }

  getLootboxes(guildId: string): Lootbox[] {
    return this.data.lootboxes.filter(lb => lb.guildId === guildId);
  }

  getLootbox(guildId: string, lootboxId: string): Lootbox | undefined {
    return this.data.lootboxes.find(lb => lb.guildId === guildId && lb.id === lootboxId);
  }

  addLootbox(lootbox: Lootbox): void {
    this.data.lootboxes.push(lootbox);
    this.markDirty();
  }

  removeLootbox(guildId: string, lootboxId: string): boolean {
    const index = this.data.lootboxes.findIndex(lb => lb.guildId === guildId && lb.id === lootboxId);
    if (index !== -1) {
      this.data.lootboxes.splice(index, 1);
      this.markDirty();
      return true;
    }
    return false;
  }

  getDefaultShopItems(guildId?: string): ShopItem[] {
    const defaultItems: ShopItem[] = [
      {
        id: 'boost_1.5x',
        name: '1.5x Currency Boost',
        description: 'Increases currency earning by 1.5x',
        price: 5000,
        type: 'boost' as const,
        value: 1.5,
        multiPurchase: false
      },
      {
        id: 'boost_2x',
        name: '2x Currency Boost',
        description: 'Increases currency earning by 2x',
        price: 9000,
        type: 'boost' as const,
        value: 2,
        multiPurchase: false
      },
      {
        id: 'boost_10x',
        name: '10x Currency Boost',
        description: 'Increases currency earning by 10x',
        price: 15000,
        type: 'boost' as const,
        value: 10,
        multiPurchase: false
      },
      {
        id: 'boost_100x',
        name: '100x Currency Boost',
        description: 'Increases currency earning by 100x',
        price: 30000000,
        type: 'boost' as const,
        value: 100,
        multiPurchase: false
      },
      {
        id: 'passive_income',
        name: '💰 Passive Income Upgrade',
        description: 'Earn +1💰/second passively (stacks with base passive earnings)',
        price: 5000,
        type: 'item' as const,
        multiPurchase: false
      }
    ];

    // Apply guild-specific overrides if guildId provided
    if (guildId && this.data.defaultItemOverrides[guildId]) {
      return defaultItems.map(item => {
        if (this.data.defaultItemOverrides[guildId][item.id]) {
          return { ...item, multiPurchase: this.data.defaultItemOverrides[guildId][item.id].multiPurchase };
        }
        return item;
      });
    }

    return defaultItems;
  }

  getCustomShopItems(guildId: string): CustomShopItem[] {
    return this.data.customShopItems.filter(item => item.guildId === guildId).map(item => {
      if (!item.emoji) {
        item.emoji = '🎁';
      }
      if (item.multiPurchase === undefined) {
        item.multiPurchase = false;
      }
      return item;
    });
  }

  getCustomShopItem(guildId: string, itemId: string): CustomShopItem | undefined {
    return this.data.customShopItems.find(item => item.guildId === guildId && item.id === itemId);
  }

  addCustomShopItem(item: CustomShopItem): void {
    this.data.customShopItems.push(item);
    this.markDirty();
  }

  getRoleShopItems(guildId: string): RoleShopItem[] {
    return this.data.roleShopItems.filter(item => item.guildId === guildId);
  }

  addRoleShopItem(item: RoleShopItem): void {
    this.data.roleShopItems.push(item);
    this.markDirty();
  }

  removeRoleShopItem(guildId: string, roleId: string): boolean {
    const index = this.data.roleShopItems.findIndex(item => item.guildId === guildId && item.roleId === roleId);
    if (index !== -1) {
      this.data.roleShopItems.splice(index, 1);
      this.markDirty();
      return true;
    }
    return false;
  }

  getRotatingShopItems(guildId: string): RotatingShopItem[] {
    return this.data.rotatingShopItems.filter(item => item.guildId === guildId);
  }

  addRotatingShopItem(item: RotatingShopItem): void {
    this.data.rotatingShopItems.push(item);
    this.markDirty();
  }

  removeRotatingShopItem(guildId: string, itemId: string): boolean {
    const index = this.data.rotatingShopItems.findIndex(item => item.guildId === guildId && item.id === itemId);
    if (index !== -1) {
      this.data.rotatingShopItems.splice(index, 1);
      this.markDirty();
      return true;
    }
    return false;
  }

  updateRotatingShopItem(guildId: string, itemId: string, updates: { name?: string; price?: number; chancePercent?: number }): boolean {
    const item = this.data.rotatingShopItems.find(item => item.guildId === guildId && item.id === itemId);
    if (item) {
      if (updates.name !== undefined) item.name = updates.name;
      if (updates.price !== undefined) item.price = updates.price;
      if (updates.chancePercent !== undefined) item.chancePercent = Math.min(100, Math.max(0, updates.chancePercent));
      this.markDirty();
      return true;
    }
    return false;
  }

  getCurrentRotatingStock(guildId: string): string[] {
    const RESTOCK_INTERVAL = 5 * 60 * 1000;
    const now = Date.now();
    
    if (!this.data.rotatingShopStock[guildId]) {
      this.data.rotatingShopStock[guildId] = {
        guildId,
        currentItems: [],
        lastRestock: 0
      };
    }

    const stock = this.data.rotatingShopStock[guildId];
    
    if (now - stock.lastRestock >= RESTOCK_INTERVAL) {
      const availableItems = this.getRotatingShopItems(guildId);
      const selectedItems: string[] = [];
      
      for (const item of availableItems) {
        const roll = Math.random() * 100;
        if (roll < item.chancePercent) {
          selectedItems.push(item.id);
        }
      }
      
      stock.currentItems = selectedItems;
      stock.lastRestock = now;
      this.markDirty();
    }
    
    return stock.currentItems;
  }

  getTimeUntilRestock(guildId: string): number {
    const RESTOCK_INTERVAL = 5 * 60 * 1000;
    if (!this.data.rotatingShopStock[guildId]) {
      return 0;
    }
    const stock = this.data.rotatingShopStock[guildId];
    const elapsed = Date.now() - stock.lastRestock;
    return Math.max(0, RESTOCK_INTERVAL - elapsed);
  }

  removeCustomShopItem(guildId: string, itemId: string): boolean {
    const index = this.data.customShopItems.findIndex(item => item.guildId === guildId && item.id === itemId);
    if (index !== -1) {
      this.data.customShopItems.splice(index, 1);
      this.markDirty();
      return true;
    }
    return false;
  }

  updateCustomShopItem(guildId: string, itemId: string, updates: { name?: string; price?: number }): boolean {
    const item = this.getCustomShopItem(guildId, itemId);
    if (item) {
      if (updates.name !== undefined) item.name = updates.name;
      if (updates.price !== undefined) item.price = updates.price;
      this.markDirty();
      return true;
    }
    return false;
  }

  updateLootbox(guildId: string, lootboxId: string, updates: { name?: string; price?: number }): boolean {
    const lootbox = this.getLootbox(guildId, lootboxId);
    if (lootbox) {
      if (updates.name !== undefined) lootbox.name = updates.name;
      if (updates.price !== undefined) lootbox.price = updates.price;
      this.markDirty();
      return true;
    }
    return false;
  }

  removeLootboxItem(guildId: string, lootboxId: string, itemName: string): boolean {
    const lootbox = this.getLootbox(guildId, lootboxId);
    if (lootbox) {
      const index = lootbox.items.findIndex(item => item.name.toLowerCase() === itemName.toLowerCase());
      if (index !== -1) {
        lootbox.items.splice(index, 1);
        this.markDirty();
        return true;
      }
    }
    return false;
  }

  getManagers(guildId: string): string[] {
    if (!this.data.managers[guildId]) {
      this.data.managers[guildId] = [];
    }
    return this.data.managers[guildId];
  }

  addManager(guildId: string, userId: string): boolean {
    if (!this.data.managers[guildId]) {
      this.data.managers[guildId] = [];
    }
    if (!this.data.managers[guildId].includes(userId)) {
      this.data.managers[guildId].push(userId);
      this.markDirty();
      return true;
    }
    return false;
  }

  removeManager(guildId: string, userId: string): boolean {
    if (!this.data.managers[guildId]) {
      return false;
    }
    const index = this.data.managers[guildId].indexOf(userId);
    if (index !== -1) {
      this.data.managers[guildId].splice(index, 1);
      this.markDirty();
      return true;
    }
    return false;
  }

  isManager(guildId: string, userId: string): boolean {
    if (!this.data.managers[guildId]) {
      return false;
    }
    return this.data.managers[guildId].includes(userId);
  }

  getBannedUsers(guildId: string): string[] {
    if (!this.data.bannedUsers[guildId]) {
      this.data.bannedUsers[guildId] = [];
    }
    return this.data.bannedUsers[guildId];
  }

  banUser(guildId: string, userId: string): boolean {
    if (!this.data.bannedUsers[guildId]) {
      this.data.bannedUsers[guildId] = [];
    }
    if (!this.data.bannedUsers[guildId].includes(userId)) {
      this.data.bannedUsers[guildId].push(userId);
      this.markDirty();
      return true;
    }
    return false;
  }

  unbanUser(guildId: string, userId: string): boolean {
    if (!this.data.bannedUsers[guildId]) {
      return false;
    }
    const index = this.data.bannedUsers[guildId].indexOf(userId);
    if (index !== -1) {
      this.data.bannedUsers[guildId].splice(index, 1);
      this.markDirty();
      return true;
    }
    return false;
  }

  isBanned(guildId: string, userId: string): boolean {
    if (!this.data.bannedUsers[guildId]) {
      return false;
    }
    return this.data.bannedUsers[guildId].includes(userId);
  }

  clearInventory(guildId: string, userId: string): void {
    const user = this.getUser(guildId, userId);
    user.inventory = [];
    user.balance = 0;
    this.markDirty();
  }

  removeFromInventory(guildId: string, userId: string, itemName: string): boolean {
    const user = this.getUser(guildId, userId);
    const index = user.inventory.findIndex(item => item.toLowerCase() === itemName.toLowerCase());
    if (index !== -1) {
      user.inventory.splice(index, 1);
      this.markDirty();
      return true;
    }
    return false;
  }

  markItemAsPurchased(guildId: string, userId: string, itemId: string): void {
    const user = this.getUser(guildId, userId);
    if (!user.purchasedItems.includes(itemId)) {
      user.purchasedItems.push(itemId);
      this.markDirty();
    }
  }

  hasUserPurchased(guildId: string, userId: string, itemId: string): boolean {
    const user = this.getUser(guildId, userId);
    return user.purchasedItems.includes(itemId);
  }

  setItemMultiPurchase(guildId: string, itemId: string, multiPurchase: boolean): boolean {
    // Try custom items first
    const item = this.getCustomShopItem(guildId, itemId);
    if (item) {
      item.multiPurchase = multiPurchase;
      this.markDirty();
      return true;
    }

    // Check if it's a default item
    const defaultItems = this.getDefaultShopItems();
    const defaultItem = defaultItems.find(i => i.id === itemId);
    if (defaultItem) {
      if (!this.data.defaultItemOverrides[guildId]) {
        this.data.defaultItemOverrides[guildId] = {};
      }
      this.data.defaultItemOverrides[guildId][itemId] = { multiPurchase };
      this.markDirty();
      return true;
    }

    return false;
  }

  isCoinflipEnabled(guildId: string): boolean {
    if (this.data.coinflipEnabled[guildId] === undefined) {
      return true;
    }
    return this.data.coinflipEnabled[guildId];
  }

  setCoinflipEnabled(guildId: string, enabled: boolean): void {
    this.data.coinflipEnabled[guildId] = enabled;
    this.markDirty();
  }

  resetAllUsers(guildId: string): void {
    if (this.data.users[guildId]) {
      this.data.users[guildId] = {};
      this.markDirty();
    }
  }

  public getDuelChallenges(): any[] {
    if (!this.data.duelChallenges) this.data.duelChallenges = [];
    return this.data.duelChallenges;
  }

  public setDuelChallenges(challenges: any[]): void {
    this.data.duelChallenges = challenges;
    this.markDirty();
  }

  public getFaceoffChallenges(): any[] {
    if (!this.data.faceoffChallenges) this.data.faceoffChallenges = [];
    return this.data.faceoffChallenges;
  }

  public setFaceoffChallenges(challenges: any[]): void {
    this.data.faceoffChallenges = challenges;
    this.markDirty();
  }

  public getRpsChallenges(): any[] {
    if (!this.data.rpsChallenges) this.data.rpsChallenges = [];
    return this.data.rpsChallenges;
  }

  public setRpsChallenges(challenges: any[]): void {
    this.data.rpsChallenges = challenges;
    this.markDirty();
  }

  public getTradeOffers(): any[] {
    if (!this.data.tradeOffers) this.data.tradeOffers = [];
    return this.data.tradeOffers;
  }

  public setTradeOffers(offers: any[]): void {
    this.data.tradeOffers = offers;
    this.markDirty();
  }

  public getDailyQuests(guildId: string): any {
    if (!this.data.dailyQuests) this.data.dailyQuests = {};
    return this.data.dailyQuests[guildId];
  }

  public setDailyQuests(guildId: string, quests: any): void {
    if (!this.data.dailyQuests) this.data.dailyQuests = {};
    this.data.dailyQuests[guildId] = quests;
    this.markDirty();
  }

  public getServerSettings(guildId: string): any {
    if (!this.data.serverSettings) this.data.serverSettings = {};
    if (!this.data.serverSettings[guildId]) {
      this.data.serverSettings[guildId] = {
        guildId,
        currencySystemEnabled: true,
        dismegleEnabled: true
      };
      this.markDirty();
    }
    return this.data.serverSettings[guildId];
  }

  public setCurrencySystemEnabled(guildId: string, enabled: boolean): void {
    const settings = this.getServerSettings(guildId);
    settings.currencySystemEnabled = enabled;
    this.markDirty();
  }

  public setDismegleEnabled(guildId: string, enabled: boolean): void {
    const settings = this.getServerSettings(guildId);
    settings.dismegleEnabled = enabled;
    this.markDirty();
  }

  public getChatSessions(): any[] {
    if (!this.data.chatSessions) this.data.chatSessions = [];
    return this.data.chatSessions;
  }

  public setChatSessions(sessions: any[]): void {
    this.data.chatSessions = sessions;
    this.markDirty();
  }

  public getMatchQueue(guildId: string): any {
    if (!this.data.matchQueue) this.data.matchQueue = {};
    if (!this.data.matchQueue[guildId]) {
      this.data.matchQueue[guildId] = {
        '1v1': [],
        'group': [],
        '1v1voice': [],
        'groupvoice': []
      };
    }
    return this.data.matchQueue[guildId];
  }

  public setMatchQueue(guildId: string, queue: any): void {
    if (!this.data.matchQueue) this.data.matchQueue = {};
    this.data.matchQueue[guildId] = queue;
    this.markDirty();
  }

  public getRotatingShopConfig(guildId: string): RotatingShopConfig {
    if (!this.data.rotatingShopConfigs) this.data.rotatingShopConfigs = {};
    if (!this.data.rotatingShopConfigs[guildId]) {
      this.data.rotatingShopConfigs[guildId] = {
        guildId,
        enabled: true,
        muteTokenPrice: 20000,
        muteTokenDuration: 5000,
        nicknameTokenPrice: 20000,
        nicknameTokenDuration: 60000,
        currentTokens: [],
        lastRestock: 0
      };
      this.markDirty();
    }
    
    // Ensure legacy configs have new fields
    if (!this.data.rotatingShopConfigs[guildId].currentTokens) {
      this.data.rotatingShopConfigs[guildId].currentTokens = [];
    }
    if (!this.data.rotatingShopConfigs[guildId].lastRestock) {
      this.data.rotatingShopConfigs[guildId].lastRestock = 0;
    }
    
    return this.data.rotatingShopConfigs[guildId];
  }

  public setRotatingShopConfig(guildId: string, config: Partial<RotatingShopConfig>): void {
    if (!this.data.rotatingShopConfigs) this.data.rotatingShopConfigs = {};
    const current = this.getRotatingShopConfig(guildId);
    this.data.rotatingShopConfigs[guildId] = { ...current, ...config };
    this.markDirty();
  }

  public getActiveEffects(): ActiveEffect[] {
    if (!this.data.activeEffects) this.data.activeEffects = [];
    return this.data.activeEffects;
  }

  public addActiveEffect(effect: ActiveEffect): void {
    if (!this.data.activeEffects) this.data.activeEffects = [];
    this.data.activeEffects.push(effect);
    this.markDirty();
  }

  public removeActiveEffect(effectId: string): void {
    if (!this.data.activeEffects) this.data.activeEffects = [];
    this.data.activeEffects = this.data.activeEffects.filter(e => e.id !== effectId);
    this.markDirty();
  }

  public getActiveEffectsByGuild(guildId: string): ActiveEffect[] {
    if (!this.data.activeEffects) this.data.activeEffects = [];
    return this.data.activeEffects.filter(e => e.guildId === guildId);
  }
}
