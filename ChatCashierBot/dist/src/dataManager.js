"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const DATA_FILE = path.join(__dirname, '../data/data.json');
class DataManager {
    data;
    hasUnsavedChanges = false;
    constructor() {
        this.data = this.loadData();
    }
    loadData() {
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
        }
        catch (error) {
            console.error('Error loading data:', error);
        }
        return { users: {}, lootboxes: [], customShopItems: [], roleShopItems: [], rotatingShopItems: [], rotatingShopStock: {}, managers: {}, bannedUsers: {}, defaultItemOverrides: {}, coinflipEnabled: {}, duelChallenges: [], faceoffChallenges: [], rpsChallenges: [], tradeOffers: [], dailyQuests: {}, achievements: [], serverSettings: {}, chatSessions: [], matchQueue: {}, dismeglePanels: {}, rotatingShopConfigs: {}, activeEffects: [] };
    }
    saveData() {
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
        }
        catch (error) {
            console.error('❌ Error saving data:', error);
        }
    }
    markDirty() {
        this.hasUnsavedChanges = true;
    }
    getUser(guildId, userId) {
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
    getAllUsers(guildId) {
        if (!this.data.users[guildId]) {
            this.data.users[guildId] = {};
        }
        return this.data.users[guildId];
    }
    updateUser(guildId, userId, updates) {
        const user = this.getUser(guildId, userId);
        Object.assign(user, updates);
        this.markDirty();
    }
    addCurrency(guildId, userId, amount) {
        const user = this.getUser(guildId, userId);
        const earnedAmount = Math.floor(amount * user.boost);
        user.balance += earnedAmount;
        this.markDirty();
    }
    addCurrencyRaw(guildId, userId, amount) {
        const user = this.getUser(guildId, userId);
        user.balance += Math.floor(amount);
        this.markDirty();
    }
    removeCurrency(guildId, userId, amount) {
        const user = this.getUser(guildId, userId);
        if (user.balance >= amount) {
            user.balance -= amount;
            this.markDirty();
            return true;
        }
        return false;
    }
    addToInventory(guildId, userId, item) {
        const user = this.getUser(guildId, userId);
        user.inventory.push(item);
        this.markDirty();
    }
    getLootboxes(guildId) {
        return this.data.lootboxes.filter(lb => lb.guildId === guildId);
    }
    getLootbox(guildId, lootboxId) {
        return this.data.lootboxes.find(lb => lb.guildId === guildId && lb.id === lootboxId);
    }
    addLootbox(lootbox) {
        this.data.lootboxes.push(lootbox);
        this.markDirty();
    }
    removeLootbox(guildId, lootboxId) {
        const index = this.data.lootboxes.findIndex(lb => lb.guildId === guildId && lb.id === lootboxId);
        if (index !== -1) {
            this.data.lootboxes.splice(index, 1);
            this.markDirty();
            return true;
        }
        return false;
    }
    getDefaultShopItems(guildId) {
        const defaultItems = [
            {
                id: 'boost_1.5x',
                name: '1.5x Currency Boost',
                description: 'Increases currency earning by 1.5x',
                price: 5000,
                type: 'boost',
                value: 1.5,
                multiPurchase: false
            },
            {
                id: 'boost_2x',
                name: '2x Currency Boost',
                description: 'Increases currency earning by 2x',
                price: 9000,
                type: 'boost',
                value: 2,
                multiPurchase: false
            },
            {
                id: 'boost_10x',
                name: '10x Currency Boost',
                description: 'Increases currency earning by 10x',
                price: 15000,
                type: 'boost',
                value: 10,
                multiPurchase: false
            },
            {
                id: 'boost_100x',
                name: '100x Currency Boost',
                description: 'Increases currency earning by 100x',
                price: 30000000,
                type: 'boost',
                value: 100,
                multiPurchase: false
            },
            {
                id: 'passive_income',
                name: '💰 Passive Income Upgrade',
                description: 'Earn +1💰/second passively (stacks with base passive earnings)',
                price: 5000,
                type: 'item',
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
    getCustomShopItems(guildId) {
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
    getCustomShopItem(guildId, itemId) {
        return this.data.customShopItems.find(item => item.guildId === guildId && item.id === itemId);
    }
    addCustomShopItem(item) {
        this.data.customShopItems.push(item);
        this.markDirty();
    }
    getRoleShopItems(guildId) {
        return this.data.roleShopItems.filter(item => item.guildId === guildId);
    }
    addRoleShopItem(item) {
        this.data.roleShopItems.push(item);
        this.markDirty();
    }
    removeRoleShopItem(guildId, roleId) {
        const index = this.data.roleShopItems.findIndex(item => item.guildId === guildId && item.roleId === roleId);
        if (index !== -1) {
            this.data.roleShopItems.splice(index, 1);
            this.markDirty();
            return true;
        }
        return false;
    }
    getRotatingShopItems(guildId) {
        return this.data.rotatingShopItems.filter(item => item.guildId === guildId);
    }
    addRotatingShopItem(item) {
        this.data.rotatingShopItems.push(item);
        this.markDirty();
    }
    removeRotatingShopItem(guildId, itemId) {
        const index = this.data.rotatingShopItems.findIndex(item => item.guildId === guildId && item.id === itemId);
        if (index !== -1) {
            this.data.rotatingShopItems.splice(index, 1);
            this.markDirty();
            return true;
        }
        return false;
    }
    updateRotatingShopItem(guildId, itemId, updates) {
        const item = this.data.rotatingShopItems.find(item => item.guildId === guildId && item.id === itemId);
        if (item) {
            if (updates.name !== undefined)
                item.name = updates.name;
            if (updates.price !== undefined)
                item.price = updates.price;
            if (updates.chancePercent !== undefined)
                item.chancePercent = Math.min(100, Math.max(0, updates.chancePercent));
            this.markDirty();
            return true;
        }
        return false;
    }
    getCurrentRotatingStock(guildId) {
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
            const selectedItems = [];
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
    getTimeUntilRestock(guildId) {
        const RESTOCK_INTERVAL = 5 * 60 * 1000;
        if (!this.data.rotatingShopStock[guildId]) {
            return 0;
        }
        const stock = this.data.rotatingShopStock[guildId];
        const elapsed = Date.now() - stock.lastRestock;
        return Math.max(0, RESTOCK_INTERVAL - elapsed);
    }
    removeCustomShopItem(guildId, itemId) {
        const index = this.data.customShopItems.findIndex(item => item.guildId === guildId && item.id === itemId);
        if (index !== -1) {
            this.data.customShopItems.splice(index, 1);
            this.markDirty();
            return true;
        }
        return false;
    }
    updateCustomShopItem(guildId, itemId, updates) {
        const item = this.getCustomShopItem(guildId, itemId);
        if (item) {
            if (updates.name !== undefined)
                item.name = updates.name;
            if (updates.price !== undefined)
                item.price = updates.price;
            this.markDirty();
            return true;
        }
        return false;
    }
    updateLootbox(guildId, lootboxId, updates) {
        const lootbox = this.getLootbox(guildId, lootboxId);
        if (lootbox) {
            if (updates.name !== undefined)
                lootbox.name = updates.name;
            if (updates.price !== undefined)
                lootbox.price = updates.price;
            this.markDirty();
            return true;
        }
        return false;
    }
    removeLootboxItem(guildId, lootboxId, itemName) {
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
    getManagers(guildId) {
        if (!this.data.managers[guildId]) {
            this.data.managers[guildId] = [];
        }
        return this.data.managers[guildId];
    }
    addManager(guildId, userId) {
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
    removeManager(guildId, userId) {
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
    isManager(guildId, userId) {
        if (!this.data.managers[guildId]) {
            return false;
        }
        return this.data.managers[guildId].includes(userId);
    }
    getBannedUsers(guildId) {
        if (!this.data.bannedUsers[guildId]) {
            this.data.bannedUsers[guildId] = [];
        }
        return this.data.bannedUsers[guildId];
    }
    banUser(guildId, userId) {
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
    unbanUser(guildId, userId) {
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
    isBanned(guildId, userId) {
        if (!this.data.bannedUsers[guildId]) {
            return false;
        }
        return this.data.bannedUsers[guildId].includes(userId);
    }
    clearInventory(guildId, userId) {
        const user = this.getUser(guildId, userId);
        user.inventory = [];
        user.balance = 0;
        this.markDirty();
    }
    removeFromInventory(guildId, userId, itemName) {
        const user = this.getUser(guildId, userId);
        const index = user.inventory.findIndex(item => item.toLowerCase() === itemName.toLowerCase());
        if (index !== -1) {
            user.inventory.splice(index, 1);
            this.markDirty();
            return true;
        }
        return false;
    }
    markItemAsPurchased(guildId, userId, itemId) {
        const user = this.getUser(guildId, userId);
        if (!user.purchasedItems.includes(itemId)) {
            user.purchasedItems.push(itemId);
            this.markDirty();
        }
    }
    hasUserPurchased(guildId, userId, itemId) {
        const user = this.getUser(guildId, userId);
        return user.purchasedItems.includes(itemId);
    }
    setItemMultiPurchase(guildId, itemId, multiPurchase) {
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
    isCoinflipEnabled(guildId) {
        if (this.data.coinflipEnabled[guildId] === undefined) {
            return true;
        }
        return this.data.coinflipEnabled[guildId];
    }
    setCoinflipEnabled(guildId, enabled) {
        this.data.coinflipEnabled[guildId] = enabled;
        this.markDirty();
    }
    resetAllUsers(guildId) {
        if (this.data.users[guildId]) {
            this.data.users[guildId] = {};
            this.markDirty();
        }
    }
    getDuelChallenges() {
        if (!this.data.duelChallenges)
            this.data.duelChallenges = [];
        return this.data.duelChallenges;
    }
    setDuelChallenges(challenges) {
        this.data.duelChallenges = challenges;
        this.markDirty();
    }
    getFaceoffChallenges() {
        if (!this.data.faceoffChallenges)
            this.data.faceoffChallenges = [];
        return this.data.faceoffChallenges;
    }
    setFaceoffChallenges(challenges) {
        this.data.faceoffChallenges = challenges;
        this.markDirty();
    }
    getRpsChallenges() {
        if (!this.data.rpsChallenges)
            this.data.rpsChallenges = [];
        return this.data.rpsChallenges;
    }
    setRpsChallenges(challenges) {
        this.data.rpsChallenges = challenges;
        this.markDirty();
    }
    getTradeOffers() {
        if (!this.data.tradeOffers)
            this.data.tradeOffers = [];
        return this.data.tradeOffers;
    }
    setTradeOffers(offers) {
        this.data.tradeOffers = offers;
        this.markDirty();
    }
    getDailyQuests(guildId) {
        if (!this.data.dailyQuests)
            this.data.dailyQuests = {};
        return this.data.dailyQuests[guildId];
    }
    setDailyQuests(guildId, quests) {
        if (!this.data.dailyQuests)
            this.data.dailyQuests = {};
        this.data.dailyQuests[guildId] = quests;
        this.markDirty();
    }
    getServerSettings(guildId) {
        if (!this.data.serverSettings)
            this.data.serverSettings = {};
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
    setCurrencySystemEnabled(guildId, enabled) {
        const settings = this.getServerSettings(guildId);
        settings.currencySystemEnabled = enabled;
        this.markDirty();
    }
    setDismegleEnabled(guildId, enabled) {
        const settings = this.getServerSettings(guildId);
        settings.dismegleEnabled = enabled;
        this.markDirty();
    }
    getChatSessions() {
        if (!this.data.chatSessions)
            this.data.chatSessions = [];
        return this.data.chatSessions;
    }
    setChatSessions(sessions) {
        this.data.chatSessions = sessions;
        this.markDirty();
    }
    getMatchQueue(guildId) {
        if (!this.data.matchQueue)
            this.data.matchQueue = {};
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
    setMatchQueue(guildId, queue) {
        if (!this.data.matchQueue)
            this.data.matchQueue = {};
        this.data.matchQueue[guildId] = queue;
        this.markDirty();
    }
    getRotatingShopConfig(guildId) {
        if (!this.data.rotatingShopConfigs)
            this.data.rotatingShopConfigs = {};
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
    setRotatingShopConfig(guildId, config) {
        if (!this.data.rotatingShopConfigs)
            this.data.rotatingShopConfigs = {};
        const current = this.getRotatingShopConfig(guildId);
        this.data.rotatingShopConfigs[guildId] = { ...current, ...config };
        this.markDirty();
    }
    getActiveEffects() {
        if (!this.data.activeEffects)
            this.data.activeEffects = [];
        return this.data.activeEffects;
    }
    addActiveEffect(effect) {
        if (!this.data.activeEffects)
            this.data.activeEffects = [];
        this.data.activeEffects.push(effect);
        this.markDirty();
    }
    removeActiveEffect(effectId) {
        if (!this.data.activeEffects)
            this.data.activeEffects = [];
        this.data.activeEffects = this.data.activeEffects.filter(e => e.id !== effectId);
        this.markDirty();
    }
    getActiveEffectsByGuild(guildId) {
        if (!this.data.activeEffects)
            this.data.activeEffects = [];
        return this.data.activeEffects.filter(e => e.guildId === guildId);
    }
}
exports.DataManager = DataManager;
