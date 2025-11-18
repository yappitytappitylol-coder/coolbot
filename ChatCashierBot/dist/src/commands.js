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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandHandler = void 0;
const discord_js_1 = require("discord.js");
const axios_1 = __importDefault(require("axios"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const execPromise = (0, util_1.promisify)(child_process_1.exec);
class CommandHandler {
    dataManager;
    recentResponses = new Map();
    RESPONSE_CACHE_DURATION = 5000;
    constructor(dataManager) {
        this.dataManager = dataManager;
        setInterval(() => {
            const now = Date.now();
            for (const [key, value] of this.recentResponses.entries()) {
                if (now - value.timestamp > this.RESPONSE_CACHE_DURATION) {
                    this.recentResponses.delete(key);
                }
            }
        }, 2000);
    }
    generateEmojiForItem(itemName) {
        const name = itemName.toLowerCase();
        const emojiMap = {
            vip: ['👑', '💎', '⭐', '🌟', '✨'],
            premium: ['💎', '👑', '🌟', '⭐', '💫'],
            boost: ['🚀', '⚡', '💨', '🔥', '💪'],
            pass: ['🎫', '🎟️', '🔑', '🗝️'],
            badge: ['🏅', '🎖️', '🏆', '🥇', '⭐'],
            role: ['🎭', '👤', '🎪', '🌈'],
            access: ['🔓', '🔑', '🗝️', '🚪'],
            ticket: ['🎫', '🎟️', '📜'],
            special: ['✨', '⭐', '🌟', '💫', '🎊'],
            legendary: ['👑', '💎', '🏆', '🌟'],
            rare: ['💎', '💠', '🔷', '🔶'],
            epic: ['🌟', '⭐', '💫', '✨'],
            gold: ['🥇', '💰', '🏆', '👑'],
            silver: ['🥈', '⚪', '🌙'],
            bronze: ['🥉', '🟤'],
            power: ['⚡', '🔋', '💪', '🔥'],
            speed: ['💨', '⚡', '🏃', '🚀'],
            star: ['⭐', '🌟', '✨', '💫'],
            heart: ['❤️', '💖', '💗', '💝'],
            crown: ['👑', '🌟', '💎'],
            diamond: ['💎', '💠', '🔷'],
            fire: ['🔥', '🌶️', '💥'],
            ice: ['❄️', '🧊', '💠'],
            thunder: ['⚡', '🌩️', '💥'],
            magic: ['✨', '🔮', '⭐', '🌟'],
            shield: ['🛡️', '⚔️', '🔰'],
            sword: ['⚔️', '🗡️', '🔪'],
            gift: ['🎁', '🎀', '🎉'],
            potion: ['🧪', '⚗️', '💊'],
            key: ['🔑', '🗝️'],
            coin: ['🪙', '💰', '💵'],
            gem: ['💎', '💠', '🔷'],
            ring: ['💍', '⭕'],
            trophy: ['🏆', '🥇', '🏅'],
            medal: ['🏅', '🥇', '🎖️'],
            flag: ['🚩', '🏁', '🎌'],
            book: ['📖', '📚', '📕'],
            scroll: ['📜', '📋'],
            music: ['🎵', '🎶', '🎼'],
            art: ['🎨', '🖼️', '🖌️'],
        };
        for (const [keyword, emojis] of Object.entries(emojiMap)) {
            if (name.includes(keyword)) {
                return emojis[Math.floor(Math.random() * emojis.length)];
            }
        }
        const defaultEmojis = ['🎁', '✨', '🌟', '💫', '🎊', '🎉', '💝', '🎀', '🏷️', '📦'];
        return defaultEmojis[Math.floor(Math.random() * defaultEmojis.length)];
    }
    isOwnerOrManager(message) {
        if (!message.guild)
            return false;
        const isOwner = message.guild.ownerId === message.author.id;
        const isManager = this.dataManager.isManager(message.guild.id, message.author.id);
        return isOwner || isManager;
    }
    findBestMatch(searchTerm, items) {
        if (items.length === 0)
            return null;
        const search = searchTerm.toLowerCase().trim();
        // Exact ID match
        let match = items.find(i => i.id === search);
        if (match)
            return match;
        // Exact name match
        match = items.find(i => i.name.toLowerCase() === search);
        if (match)
            return match;
        // Calculate similarity scores for all items
        const scored = items.map(item => {
            const itemName = item.name.toLowerCase();
            let score = 0;
            // Exact match gets highest score
            if (itemName === search) {
                score = 1000;
            }
            // Name starts with search term
            else if (itemName.startsWith(search)) {
                score = 500;
            }
            // Name contains search term
            else if (itemName.includes(search)) {
                score = 300;
            }
            // Check word matches
            else {
                const searchWords = search.split(' ');
                const itemWords = itemName.split(' ');
                let wordMatches = 0;
                for (const searchWord of searchWords) {
                    for (const itemWord of itemWords) {
                        if (itemWord.includes(searchWord) || searchWord.includes(itemWord)) {
                            wordMatches++;
                        }
                    }
                }
                if (wordMatches > 0) {
                    score = wordMatches * 100;
                }
            }
            // Bonus for shorter names (more likely to be what user wants)
            if (score > 0) {
                score += (100 - Math.min(itemName.length, 100));
            }
            return { item, score };
        });
        // Sort by score (highest first)
        scored.sort((a, b) => b.score - a.score);
        // Return best match if score is good enough
        if (scored[0].score > 0) {
            return scored[0].item;
        }
        return null;
    }
    async safeReply(message, content) {
        const key = `${message.id}-${message.author.id}`;
        const response = await message.reply(content);
        if (this.recentResponses.has(key)) {
            console.log(`[DUPLICATE] Deleting duplicate response for command ${message.content}`);
            setTimeout(async () => {
                try {
                    await response.delete();
                }
                catch (error) {
                    console.error('Failed to delete duplicate:', error);
                }
            }, 50);
        }
        else {
            this.recentResponses.set(key, {
                messageId: response.id,
                timestamp: Date.now()
            });
        }
        return response;
    }
    async handleCommand(message) {
        if (!message.content.startsWith('?') || message.author.bot)
            return;
        if (!message.guild)
            return;
        const args = message.content.slice(1).trim().split(/ +/);
        const command = args.shift()?.toLowerCase();
        if (!command)
            return;
        console.log(`[CMD] Processing: ${command} | MsgID: ${message.id} | User: ${message.author.tag} | BotID: ${message.client.user?.id}`);
        // Check if user is banned (allow help and unban commands)
        if (this.dataManager.isBanned(message.guild.id, message.author.id)) {
            if (command !== 'help') {
                await this.safeReply(message, '🚫 You are banned from using this bot in this server.');
                return;
            }
        }
        try {
            switch (command) {
                case 'help':
                    await this.handleHelp(message, args);
                    break;
                case 'balance':
                case 'bal':
                    await this.handleBalance(message);
                    break;
                case 'gift':
                    await this.handleGift(message, args);
                    break;
                case 'shop':
                    await this.handleShop(message);
                    break;
                case 'tokenshop':
                    await this.handleTokenShop(message);
                    break;
                case 'buy':
                    await this.handleBuy(message, args);
                    break;
                case 'inventory':
                case 'inv':
                    await this.handleInventory(message);
                    break;
                case 'createlootbox':
                    await this.handleCreateLootbox(message, args);
                    break;
                case 'addlootboxitem':
                case 'ali':
                    await this.handleAddLootboxItem(message, args);
                    break;
                case 'lootboxes':
                    await this.handleListLootboxes(message);
                    break;
                case 'openlootbox':
                case 'open':
                    await this.handleOpenLootbox(message, args);
                    break;
                case 'deletelootbox':
                    await this.handleDeleteLootbox(message, args);
                    break;
                case 'additem':
                    await this.handleAddItem(message, args);
                    break;
                case 'removeitem':
                    await this.handleRemoveItem(message, args);
                    break;
                case 'role':
                    await this.handleAddRole(message, args);
                    break;
                case 'removerole':
                    await this.handleRemoveRole(message, args);
                    break;
                case 'edititem':
                    await this.handleEditItem(message, args);
                    break;
                case 'editlootbox':
                case 'eli':
                    await this.handleEditLootbox(message, args);
                    break;
                case 'removelootboxitem':
                case 'rli':
                    await this.handleRemoveLootboxItem(message, args);
                    break;
                case 'addmanager':
                    await this.handleAddManager(message, args);
                    break;
                case 'removemanager':
                    await this.handleRemoveManager(message, args);
                    break;
                case 'managers':
                    await this.handleListManagers(message);
                    break;
                case 'lootbox':
                    await this.handleLootboxCommand(message, args);
                    break;
                case 'giftlootbox':
                    await this.handleGiftLootbox(message, args);
                    break;
                case 'afk':
                    await this.handleAFK(message);
                    break;
                case 'deleteallitems':
                    await this.handleDeleteAllItems(message);
                    break;
                case 'ban':
                    await this.handleBan(message, args);
                    break;
                case 'unban':
                    await this.handleUnban(message, args);
                    break;
                case 'clearinventory':
                    await this.handleClearInventory(message, args);
                    break;
                case 'multipurchase':
                    await this.handleMultiPurchase(message, args);
                    break;
                case 'use':
                    await this.handleUse(message, args);
                    break;
                case 'leaderboard':
                case 'lb':
                case 'top':
                    await this.handleLeaderboard(message);
                    break;
                case 'daily':
                    await this.handleDaily(message);
                    break;
                case 'work':
                    await this.handleWork(message);
                    break;
                case 'coinflip':
                case 'cf':
                    await this.handleCoinflip(message, args);
                    break;
                case 'give':
                case 'transfer':
                    await this.handleGiveUser(message, args);
                    break;
                case 'stats':
                    await this.handleStats(message, args);
                    break;
                case 'cooldowns':
                case 'cd':
                    await this.handleCooldowns(message);
                    break;
                case 'weekly':
                    await this.handleWeekly(message);
                    break;
                case 'hourly':
                    await this.handleHourly(message);
                    break;
                case 'mine':
                    await this.handleMine(message);
                    break;
                case 'streak':
                    await this.handleStreak(message);
                    break;
                case 'heist':
                    await this.handleHeist(message);
                    break;
                case 'spin':
                    await this.handleSpin(message);
                    break;
                case 'pay':
                    await this.handlePay(message, args);
                    break;
                case 'togglecoinflip':
                    await this.handleToggleCoinflip(message);
                    break;
                case 'resetserver':
                    await this.handleResetServer(message);
                    break;
                case 'trivia':
                    await this.handleTrivia(message);
                    break;
                case 'invest':
                    await this.handleInvest(message, args);
                    break;
                case 'withdraw':
                    await this.handleWithdraw(message);
                    break;
                case 'achievements':
                case 'badges':
                    await this.handleAchievements(message);
                    break;
                case 'settitle':
                    await this.handleSetTitle(message, args);
                    break;
                case 'duel':
                    await this.handleDuel(message, args);
                    break;
                case 'accept':
                    await this.handleAcceptDuel(message, args);
                    break;
                case 'faceoff':
                    await this.handleFaceoff(message, args);
                    break;
                case 'acceptfaceoff':
                    await this.handleAcceptFaceoff(message, args);
                    break;
                case 'rps':
                    await this.handleRps(message, args);
                    break;
                case 'acceptrps':
                    await this.handleAcceptRps(message, args);
                    break;
                case 'treasure':
                case 'hunt':
                    await this.handleTreasureHunt(message);
                    break;
                case 'trade':
                    await this.handleTrade(message, args);
                    break;
                case 'accepttrade':
                    await this.handleAcceptTrade(message, args);
                    break;
                case 'quests':
                    await this.handleQuests(message);
                    break;
                case 'battlepass':
                case 'bp':
                    await this.handleBattlePass(message);
                    break;
                case 'scratch':
                    await this.handleScratchCard(message);
                    break;
                case 'vip':
                    await this.handleVIP(message, args);
                    break;
                case 'currencysystem':
                    await this.handleCurrencySystem(message, args);
                    break;
                case 'dismegle':
                    await this.handleDismegleToggle(message, args);
                    break;
                case 'tokenconfig':
                    await this.handleTokenConfig(message, args);
                    break;
                case 'findchat':
                    await this.handleFindChat(message);
                    break;
                case 'findgroup':
                    await this.handleFindGroup(message);
                    break;
                case 'findvoice':
                    await this.handleFindVoice(message);
                    break;
                case 'findgroupvoice':
                    await this.handleFindGroupVoice(message);
                    break;
                case 'leave':
                case 'end':
                    await this.handleLeaveChat(message);
                    break;
                case 'panel':
                    await this.handlePanel(message);
                    break;
                case 'save':
                    await this.handleSaveChat(message);
                    break;
                case 'interests':
                case 'tag':
                    await this.handleInterests(message, args);
                    break;
                case 'flag':
                    await this.handleFlag(message, args);
                    break;
                case 'sticker':
                    await this.handleSticker(message, args);
                    break;
                default:
                    break;
            }
        }
        catch (error) {
            console.error('Error handling command:', error);
            await this.safeReply(message, 'An error occurred while processing your command.');
        }
    }
    async handleHelp(message, args = []) {
        if (args.length > 0 && args[0].toLowerCase() === 'dismegle') {
            await this.handleDismegleHelp(message);
            return;
        }
        const isOwner = message.guild?.ownerId === message.author.id;
        const isManager = this.isOwnerOrManager(message);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x00D9FF)
            .setTitle('✦ 💎 YAPCORD DEALER - COMMAND CENTER 💎 ✦')
            .setDescription(`╔═══════════════════════════════════════╗\n` +
            `║  💬 **Earn 100 currency per message!** \n` +
            `║  ⚡ **Boosts multiply your earnings**   \n` +
            `╚═══════════════════════════════════════╝`)
            .addFields({
            name: '\u200b',
            value: '```🎯 QUICK START COMMANDS```',
            inline: false
        }, {
            name: '💰 Get Rich Quick',
            value: '╰─➤ `?daily` • Claim daily rewards (+streaks!)\n' +
                '╰─➤ `?weekly` • 5000 currency bonus\n' +
                '╰─➤ `?work` • Random earnings (1hr CD)\n' +
                '╰─➤ `?afk` • Earn while away (5/sec)',
            inline: true
        }, {
            name: '🛍️ Shopping',
            value: '╰─➤ `?shop` • Browse premium items\n' +
                '╰─➤ `?buy <name>` • Purchase items\n' +
                '╰─➤ `?lootbox open <name>` • Open boxes\n' +
                '╰─➤ `?inventory` • View your items',
            inline: true
        }, {
            name: '🎮 Fun & Games',
            value: '╰─➤ `?coinflip <amt> <h/t>` • Choose & gamble\n' +
                '╰─➤ `?trivia` • Answer questions (5min CD)\n' +
                '╰─➤ `?scratch` • Buy lottery scratch cards\n' +
                '╰─➤ `?treasure` • Purchase treasure maps',
            inline: true
        }, {
            name: '\u200b',
            value: '```🎯 NEW FEATURES - 10 ADDITIONS!```',
            inline: false
        }, {
            name: '⚔️ PvP & Social',
            value: '╰─➤ `?duel @user <wager>` • Battle for currency\n' +
                '╰─➤ `?accept` • Accept duel challenge\n' +
                '╰─➤ `?trade @user <you> <them>` • Trade currency\n' +
                '╰─➤ `?accepttrade` • Accept trade offer',
            inline: true
        }, {
            name: '📈 Investment & Economy',
            value: '╰─➤ `?invest <amt> <duration>` • Lock for profit\n' +
                '╰─➤ `?withdraw` • Claim matured investments\n' +
                '╰─➤ `?vip` • View VIP membership\n' +
                '╰─➤ `?vip buy <7d|30d>` • Purchase VIP',
            inline: true
        }, {
            name: '🏆 Progression & Quests',
            value: '╰─➤ `?achievements` • View achievement progress\n' +
                '╰─➤ `?settitle <name>` • Equip earned titles\n' +
                '╰─➤ `?quests` • Daily quest objectives\n' +
                '╰─➤ `?battlepass` • View BP progress',
            inline: true
        }, {
            name: '\u200b',
            value: '```📊 ACCOUNT & INFO```',
            inline: false
        }, {
            name: '💳 Your Account',
            value: '`?balance` • `?inventory` • `?use <item>` • `?cooldowns` • `?leaderboard` • `?stats`',
            inline: false
        });
        if (isManager) {
            embed.addFields({
                name: '\u200b',
                value: '```⚙️ MANAGER COMMANDS```',
                inline: false
            });
            embed.addFields({
                name: '🛍️ Shop Management',
                value: '╰─➤ `?additem <name> <price>` • Create item\n' +
                    '╰─➤ `?edititem <name> <field> <value>` • Edit item\n' +
                    '╰─➤ `?removeitem <name>` • Delete item',
                inline: true
            });
            embed.addFields({
                name: '🎁 Lootbox Management',
                value: '╰─➤ `?createlootbox <name> <price>`\n' +
                    '╰─➤ `?eli <name> <field> <value>` • Edit lootbox\n' +
                    '╰─➤ `?ali <box> <item> <%>` • Add item\n' +
                    '╰─➤ `?rli <box> <item>` • Remove item\n' +
                    '╰─➤ `?deletelootbox <name>`',
                inline: true
            });
            embed.addFields({
                name: '💎 Admin Tools',
                value: '╰─➤ `?gift @user <amount>` • Gift currency\n' +
                    '╰─➤ `?giftlootbox @user <box>` • Gift box\n' +
                    '╰─➤ `?deleteallitems` • ⚠️ Delete all\n' +
                    '╰─➤ `?role <@role> <price>` • Add role to shop\n' +
                    '╰─➤ `?removerole <@role>` • Remove role',
                inline: true
            });
        }
        if (isOwner) {
            embed.addFields({
                name: '\u200b',
                value: '```👑 OWNER ONLY COMMANDS```',
                inline: false
            });
            embed.addFields({
                name: '👥 Manager System',
                value: '╰─➤ `?addmanager @user` • Add manager\n' +
                    '╰─➤ `?removemanager @user` • Remove manager\n' +
                    '╰─➤ `?managers` • List all managers',
                inline: true
            });
            embed.addFields({
                name: '🔧 Moderation',
                value: '╰─➤ `?ban @user` • Ban from bot\n' +
                    '╰─➤ `?unban @user` • Unban user\n' +
                    '╰─➤ `?clearinventory @user` • Reset user\n' +
                    '╰─➤ `?multipurchase <item> <on/off>`\n' +
                    '╰─➤ `?togglecoinflip` • Toggle gambling\n' +
                    '╰─➤ `?resetserver` • ⚠️ Reset ALL users',
                inline: true
            });
        }
        if (isOwner) {
            embed.addFields({
                name: '⚙️ System Toggles',
                value: '╰─➤ `?currencysystem <on/off>` • Toggle chat earnings\n' +
                    '╰─➤ `?dismegle <on/off>` • Toggle Dismegle features',
                inline: false
            });
        }
        embed.addFields({
            name: '🎲 Dismegle - Random Chat',
            value: '╰─➤ `?panel` • Create interactive Dismegle panel\n' +
                '╰─➤ `?interests add [tags]` • Add interests for better matching\n' +
                '╰─➤ `?save` • Export chat log to your DMs\n' +
                '╰─➤ `?help dismegle` • View all Dismegle commands!',
            inline: false
        });
        embed.addFields({
            name: '🎨 Sticker Creator',
            value: '╰─➤ `?sticker <url> <name>` • Create animated sticker from GIF',
            inline: false
        });
        embed.setFooter({ text: '✨ Need help? Most commands use fuzzy name matching - no IDs needed!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleDismegleHelp(message) {
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFF1493)
            .setTitle('🎲 DISMEGLE - Random Chat Experience')
            .setDescription('**Omegle-style random matching on Discord!**\n\n' +
            'Get matched with random users for private conversations.\n' +
            'Earn currency for each chat session!\n\n' +
            '```✨ AVAILABLE MODES```')
            .addFields({
            name: '💬 Text Chats',
            value: '╰─➤ `?findchat` • 1-on-1 text chat\n' +
                '╰─➤ `?findgroup` • Group text (4 users)',
            inline: true
        }, {
            name: '🎤 Voice Chats',
            value: '╰─➤ `?findvoice` • 1-on-1 voice chat\n' +
                '╰─➤ `?findgroupvoice` • Group voice (4 users)',
            inline: true
        }, {
            name: '🎯 How It Works',
            value: '1️⃣ Use a match command\n' +
                '2️⃣ Wait for your match\n' +
                '3️⃣ Chat in private channel\n' +
                '4️⃣ Use `?leave` to end & earn rewards!',
            inline: false
        }, {
            name: '💰 Rewards',
            value: '• Earn currency based on chat duration\n' +
                '• Minimum 100 💰 per session\n' +
                '• +50 💰 per minute chatted\n' +
                '• Stats tracked automatically!',
            inline: false
        }, {
            name: '⚙️ Commands',
            value: '╰─➤ `?leave` or `?end` • Exit current chat',
            inline: false
        })
            .setFooter({ text: '🔒 Safe, moderated, and fun! Server owners can toggle with ?dismegle on/off' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleBalance(message) {
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle(`💵 ${message.author.username}'s Balance`)
            .addFields({ name: '💰 Currency', value: `\`${user.balance.toLocaleString()}\` 💵`, inline: true }, { name: '⚡ Boost Multiplier', value: `\`${user.boost}x\` 🚀`, inline: true })
            .setFooter({ text: '💬 Send messages to earn 100 currency each! 🎉' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleGift(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can gift currency!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?gift <@user> <amount>');
            return;
        }
        const targetUser = message.mentions.users.first();
        if (!targetUser) {
            await this.safeReply(message, '❌ Please mention a valid user!');
            return;
        }
        const amount = parseInt(args[1]);
        if (isNaN(amount) || amount <= 0) {
            await this.safeReply(message, '❌ Please provide a valid positive amount!');
            return;
        }
        this.dataManager.addCurrency(message.guild.id, targetUser.id, amount);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle('🎁 Currency Gifted!')
            .setDescription(`✨ ${message.author} gifted **${amount.toLocaleString()}** 💰 currency to ${targetUser}! 🎉`);
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleShop(message) {
        const shopItems = this.dataManager.getDefaultShopItems(message.guild.id);
        const customItems = this.dataManager.getCustomShopItems(message.guild.id);
        const roleItems = this.dataManager.getRoleShopItems(message.guild.id);
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const tokenConfig = this.dataManager.getRotatingShopConfig(message.guild.id);
        const ITEMS_PER_PAGE = 6;
        // Check if restock is needed (every hour)
        const now = Date.now();
        const HOUR_MS = 60 * 60 * 1000;
        if (tokenConfig.enabled && (now - tokenConfig.lastRestock >= HOUR_MS || tokenConfig.currentTokens.length === 0)) {
            // Restock: randomly select 1-2 tokens for variety
            const allTokenTypes = ['token_mute', 'token_nickname'];
            const shuffled = [...allTokenTypes].sort(() => Math.random() - 0.5);
            const numToSelect = Math.floor(Math.random() * 2) + 1; // 1 or 2 tokens
            const selected = shuffled.slice(0, numToSelect);
            this.dataManager.setRotatingShopConfig(message.guild.id, {
                currentTokens: selected,
                lastRestock: now
            });
            tokenConfig.currentTokens = selected;
            tokenConfig.lastRestock = now;
        }
        const tokenItems = [];
        if (tokenConfig.enabled && tokenConfig.currentTokens.length > 0) {
            const muteDuration = tokenConfig.muteTokenDuration;
            const nicknameDuration = tokenConfig.nicknameTokenDuration;
            const muteTimeText = muteDuration >= 60000
                ? `${Math.floor(muteDuration / 60000)} minute${Math.floor(muteDuration / 60000) !== 1 ? 's' : ''}`
                : `${Math.floor(muteDuration / 1000)} second${Math.floor(muteDuration / 1000) !== 1 ? 's' : ''}`;
            const nicknameTimeText = nicknameDuration >= 60000
                ? `${Math.floor(nicknameDuration / 60000)} minute${Math.floor(nicknameDuration / 60000) !== 1 ? 's' : ''}`
                : `${Math.floor(nicknameDuration / 1000)} second${Math.floor(nicknameDuration / 1000) !== 1 ? 's' : ''}`;
            // Only show currently available tokens
            if (tokenConfig.currentTokens.includes('token_mute')) {
                tokenItems.push({
                    id: 'token_mute',
                    name: 'Mute Token',
                    description: `Timeout a user for ${muteTimeText} (22% chance for 10s)`,
                    price: tokenConfig.muteTokenPrice,
                    emoji: '🔇',
                    isToken: true,
                    multiPurchase: true
                });
            }
            if (tokenConfig.currentTokens.includes('token_nickname')) {
                tokenItems.push({
                    id: 'token_nickname',
                    name: 'Nickname Token',
                    description: `Change a user's nickname for ${nicknameTimeText}`,
                    price: tokenConfig.nicknameTokenPrice,
                    emoji: '📝',
                    isToken: true,
                    multiPurchase: true
                });
            }
        }
        const allShopItems = [
            ...shopItems,
            ...tokenItems,
            ...customItems,
            ...roleItems.map(r => ({
                id: r.id,
                name: r.roleName,
                price: r.price,
                emoji: '🎭',
                isRole: true,
                roleId: r.roleId,
                roleName: r.roleName,
                multiPurchase: false
            }))
        ];
        const itemPages = [];
        for (let i = 0; i < allShopItems.length; i += ITEMS_PER_PAGE) {
            itemPages.push(allShopItems.slice(i, i + ITEMS_PER_PAGE));
        }
        const totalPages = itemPages.length > 0 ? itemPages.length + 1 : 1;
        let currentPage = 0;
        const createEmbed = (page) => {
            const isLootboxPage = page >= itemPages.length;
            const colors = [0xFF1493, 0x00D9FF, 0xFF6B6B, 0xFFD700, 0x9B59B6, 0x00FF7F];
            const pageColor = colors[page % colors.length];
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(isLootboxPage ? 0xFF6600 : pageColor)
                .setTitle(isLootboxPage ? '✦ 🎰 MYSTERY LOOTBOXES 🎁 ✦' : '✦ 💎 PREMIUM MEGA SHOP 🛍️ ✦');
            let descriptionText = `\`\`\`diff\n` +
                `+ YOUR WALLET\n` +
                `\`\`\`\n` +
                `💰 **Balance:** \`${user.balance.toLocaleString()}\` currency\n` +
                `⚡ **Boost:** \`${user.boost}x\` multiplier\n` +
                `🎯 **VIP:** ${user.vipTier ? `Tier ${user.vipTier} 👑` : 'None'}\n`;
            // Add rotating shop timer if enabled
            if (tokenConfig.enabled && tokenConfig.lastRestock > 0) {
                const timeUntilRestock = (tokenConfig.lastRestock + HOUR_MS) - now;
                const minutesLeft = Math.floor(timeUntilRestock / 60000);
                const secondsLeft = Math.floor((timeUntilRestock % 60000) / 1000);
                descriptionText += `🎫 **Token Shop:** Restocks in \`${minutesLeft}m ${secondsLeft}s\`\n`;
            }
            descriptionText += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
            embed.setDescription(descriptionText);
            if (page < itemPages.length) {
                const pageItems = itemPages[page];
                pageItems.forEach((item, index) => {
                    const canAfford = user.balance >= item.price;
                    const owned = user.purchasedItems?.includes(item.id);
                    const memberHasRole = item.isRole ? message.guild.members.cache.get(message.author.id)?.roles.cache.has(item.roleId) : false;
                    const isOwned = owned || memberHasRole;
                    const priceDisplay = canAfford ? `\`${item.price.toLocaleString()}\` 💰` : `~~${item.price.toLocaleString()}~~ 💰`;
                    const statusIcon = isOwned ? '✅' : canAfford ? '🟢' : '🔴';
                    const statusText = isOwned ? '**OWNED**' : canAfford ? '**AVAILABLE**' : '**LOCKED**';
                    const itemEmoji = item.isRole ? '🎭' : ('emoji' in item ? item.emoji : '⚡');
                    const displayName = item.isRole ? item.roleName : item.name;
                    const description = 'description' in item ? `\n> *${item.description}*` : '';
                    embed.addFields({
                        name: `${statusIcon} ${itemEmoji} ${displayName}`,
                        value: `${description}\n` +
                            `💵 **Price:** ${priceDisplay}\n` +
                            `📊 **Status:** ${statusText}` +
                            (item.isRole ? `\n🎭 **Type:** Role` : '') +
                            (isOwned ? '' : canAfford ? '\n✨ **Ready to buy!**' : '\n⚠️ **Insufficient funds**'),
                        inline: true
                    });
                });
                if (pageItems.length === 0) {
                    embed.addFields({
                        name: '\u200b',
                        value: '```yaml\n📭 SHOP EMPTY\n```\n*Check back later for new items!*\n*Managers can add items with* `?additem`',
                        inline: false
                    });
                }
                else {
                    embed.addFields({
                        name: '\u200b',
                        value: `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
                            `🛒 **Quick Buy:** Use dropdown menu below\n` +
                            `💬 **Or Type:** \`?buy <item name>\`\n` +
                            `🎁 **Inventory:** \`?inventory\` to view owned items`,
                        inline: false
                    });
                }
                embed.setFooter({
                    text: `💎 Page ${page + 1}/${totalPages} • ${allShopItems.length} items available`,
                    iconURL: message.author.displayAvatarURL()
                });
            }
            else {
                if (lootboxes.length > 0) {
                    lootboxes.forEach((lb, index) => {
                        const canAfford = user.balance >= lb.price;
                        const itemCount = lb.items.length;
                        const statusIcon = canAfford ? '🟢' : '🔴';
                        const priceDisplay = canAfford ? `\`${lb.price.toLocaleString()}\` 💰` : `~~${lb.price.toLocaleString()}~~ 💰`;
                        const rarityEmojis = ['⭐', '💎', '🌟', '✨', '🔥'];
                        const boxEmoji = rarityEmojis[index % rarityEmojis.length];
                        embed.addFields({
                            name: `${statusIcon} ${boxEmoji} ${lb.name}`,
                            value: `🎲 **Contains:** ${itemCount} ${itemCount === 1 ? 'item' : 'items'}\n` +
                                `💵 **Price:** ${priceDisplay}\n` +
                                `📊 **Status:** ${canAfford ? '**AVAILABLE**' : '**LOCKED**'}\n` +
                                (canAfford ? '✨ **Ready to purchase!**' : '⚠️ **Insufficient funds**'),
                            inline: true
                        });
                    });
                    embed.addFields({
                        name: '\u200b',
                        value: `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
                            `🛒 **Buy:** Use dropdown or \`?buy <lootbox>\`\n` +
                            `🎰 **Open:** \`?lootbox open <name>\` after buying\n` +
                            `📋 **Drop Rates:** \`?lootboxes\` for full details`,
                        inline: false
                    });
                }
                else {
                    embed.addFields({
                        name: '\u200b',
                        value: '```yaml\n🎰 NO LOOTBOXES AVAILABLE\n```\n*Managers can create them with* `?createlootbox`\n*Add mystery items for users to unbox!*',
                        inline: false
                    });
                }
                embed.setFooter({
                    text: `💎 Page ${totalPages}/${totalPages} • ${lootboxes.length} lootboxes available`,
                    iconURL: message.author.displayAvatarURL()
                });
            }
            return embed;
        };
        const createButtons = (page) => {
            const row = new discord_js_1.ActionRowBuilder()
                .addComponents(new discord_js_1.ButtonBuilder()
                .setCustomId('prev')
                .setLabel('◀ Previous')
                .setStyle(discord_js_1.ButtonStyle.Primary)
                .setDisabled(page === 0), new discord_js_1.ButtonBuilder()
                .setCustomId('page')
                .setLabel(`${page + 1}/${totalPages}`)
                .setStyle(discord_js_1.ButtonStyle.Secondary)
                .setDisabled(true), new discord_js_1.ButtonBuilder()
                .setCustomId('next')
                .setLabel('Next ▶')
                .setStyle(discord_js_1.ButtonStyle.Primary)
                .setDisabled(page === totalPages - 1));
            return row;
        };
        const createSelectMenu = (page) => {
            if (page < itemPages.length) {
                const pageItems = itemPages[page];
                if (pageItems.length === 0)
                    return null;
                const options = pageItems.map(item => {
                    const canAfford = user.balance >= item.price;
                    const owned = user.purchasedItems?.includes(item.id);
                    const emoji = 'emoji' in item ? item.emoji : '⚡';
                    const displayName = item.isRole ? item.roleName : item.name;
                    const label = displayName.length > 100 ? displayName.substring(0, 97) + '...' : displayName;
                    const description = `${item.price.toLocaleString()} currency ${owned ? '• OWNED' : canAfford ? '• Available' : '• Locked'}`;
                    return new discord_js_1.StringSelectMenuOptionBuilder()
                        .setLabel(label)
                        .setValue(item.id)
                        .setDescription(description.length > 100 ? description.substring(0, 97) + '...' : description)
                        .setEmoji(emoji);
                });
                const menu = new discord_js_1.StringSelectMenuBuilder()
                    .setCustomId('buy_item')
                    .setPlaceholder('🛒 Select an item to purchase...')
                    .addOptions(options);
                return new discord_js_1.ActionRowBuilder().addComponents(menu);
            }
            else {
                if (lootboxes.length === 0)
                    return null;
                const options = lootboxes.slice(0, 25).map(lb => {
                    const canAfford = user.balance >= lb.price;
                    const label = lb.name.length > 100 ? lb.name.substring(0, 97) + '...' : lb.name;
                    const description = `${lb.price.toLocaleString()} currency • ${lb.items.length} items ${canAfford ? '• Available' : '• Locked'}`;
                    return new discord_js_1.StringSelectMenuOptionBuilder()
                        .setLabel(label)
                        .setValue(lb.id)
                        .setDescription(description.length > 100 ? description.substring(0, 97) + '...' : description)
                        .setEmoji('🎁');
                });
                const menu = new discord_js_1.StringSelectMenuBuilder()
                    .setCustomId('buy_lootbox')
                    .setPlaceholder('🎁 Select a lootbox to purchase...')
                    .addOptions(options);
                return new discord_js_1.ActionRowBuilder().addComponents(menu);
            }
        };
        const components = [createButtons(currentPage)];
        const selectMenu = createSelectMenu(currentPage);
        if (selectMenu)
            components.push(selectMenu);
        const response = await this.safeReply(message, {
            embeds: [createEmbed(currentPage)],
            components: components
        });
        const collector = response.createMessageComponentCollector({
            time: 120000
        });
        collector.on('collect', async (interaction) => {
            if (interaction.user.id !== message.author.id) {
                await interaction.reply({ content: '❌ This is not your shop menu!', flags: discord_js_1.MessageFlags.Ephemeral });
                return;
            }
            if (interaction.isButton()) {
                if (interaction.customId === 'prev') {
                    currentPage = Math.max(0, currentPage - 1);
                }
                else if (interaction.customId === 'next') {
                    currentPage = Math.min(totalPages - 1, currentPage + 1);
                }
                const newComponents = [createButtons(currentPage)];
                const newSelectMenu = createSelectMenu(currentPage);
                if (newSelectMenu)
                    newComponents.push(newSelectMenu);
                await interaction.update({
                    embeds: [createEmbed(currentPage)],
                    components: newComponents
                });
            }
            else if (interaction.isStringSelectMenu()) {
                const selectedId = interaction.values[0];
                const updatedUser = this.dataManager.getUser(message.guild.id, message.author.id);
                if (interaction.customId === 'buy_item') {
                    const item = allShopItems.find(i => i.id === selectedId);
                    if (!item) {
                        await interaction.reply({ content: '❌ Item not found!', flags: discord_js_1.MessageFlags.Ephemeral });
                        return;
                    }
                    const owned = updatedUser.purchasedItems?.includes(item.id);
                    const canBuyMultiple = item.multiPurchase;
                    if (owned && !canBuyMultiple) {
                        await interaction.reply({ content: `❌ You already own **${item.name}**! This item can only be purchased once.`, flags: discord_js_1.MessageFlags.Ephemeral });
                        return;
                    }
                    if (updatedUser.balance < item.price) {
                        await interaction.reply({ content: `❌ You need **${item.price.toLocaleString()}** 💰 but only have **${updatedUser.balance.toLocaleString()}** 💰!`, flags: discord_js_1.MessageFlags.Ephemeral });
                        return;
                    }
                    this.dataManager.removeCurrency(message.guild.id, message.author.id, item.price);
                    if ('isRole' in item && item.isRole) {
                        try {
                            const member = await message.guild.members.fetch(message.author.id);
                            const role = message.guild.roles.cache.get(item.roleId);
                            if (role) {
                                await member.roles.add(role);
                            }
                        }
                        catch (error) {
                            console.error('Error assigning role:', error);
                        }
                    }
                    else if ('description' in item && item.description.includes('Currency Boost')) {
                        const multiplier = parseFloat(item.description.match(/(\d+\.?\d*)x/)?.[1] || '1');
                        updatedUser.boost = multiplier;
                    }
                    else {
                        const emoji = 'emoji' in item ? item.emoji : '🎁';
                        this.dataManager.addToInventory(message.guild.id, message.author.id, `${emoji} ${item.name}`);
                    }
                    if (!canBuyMultiple && !owned) {
                        if (!updatedUser.purchasedItems)
                            updatedUser.purchasedItems = [];
                        updatedUser.purchasedItems.push(item.id);
                    }
                    const purchaseEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x00FF00)
                        .setTitle('✅ Purchase Successful!')
                        .setDescription(`You bought **${item.name}** for **${item.price.toLocaleString()}** 💰!\n\n💰 **New balance:** ${(updatedUser.balance).toLocaleString()}`)
                        .setFooter({ text: 'Thank you for your purchase!' });
                    await interaction.reply({ embeds: [purchaseEmbed], flags: discord_js_1.MessageFlags.Ephemeral });
                    const newComponents = [createButtons(currentPage)];
                    const newSelectMenu = createSelectMenu(currentPage);
                    if (newSelectMenu)
                        newComponents.push(newSelectMenu);
                    await response.edit({
                        embeds: [createEmbed(currentPage)],
                        components: newComponents
                    });
                }
                else if (interaction.customId === 'buy_lootbox') {
                    const lootbox = lootboxes.find(lb => lb.id === selectedId);
                    if (!lootbox) {
                        await interaction.reply({ content: '❌ Lootbox not found!', flags: discord_js_1.MessageFlags.Ephemeral });
                        return;
                    }
                    if (updatedUser.balance < lootbox.price) {
                        await interaction.reply({ content: `❌ You need **${lootbox.price.toLocaleString()}** 💰 but only have **${updatedUser.balance.toLocaleString()}** 💰!`, flags: discord_js_1.MessageFlags.Ephemeral });
                        return;
                    }
                    this.dataManager.removeCurrency(message.guild.id, message.author.id, lootbox.price);
                    this.dataManager.addToInventory(message.guild.id, message.author.id, `🎁 ${lootbox.name} (Lootbox)`);
                    const purchaseEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x9B59B6)
                        .setTitle('🎁 Lootbox Purchased!')
                        .setDescription(`You bought **${lootbox.name}** for **${lootbox.price.toLocaleString()}** 💰!\n\n💰 **New balance:** ${updatedUser.balance.toLocaleString()}\n\n🎰 Use \`?lootbox open ${lootbox.name}\` to open it!`)
                        .setFooter({ text: 'Good luck!' });
                    await interaction.reply({ embeds: [purchaseEmbed], flags: discord_js_1.MessageFlags.Ephemeral });
                    const newComponents = [createButtons(currentPage)];
                    const newSelectMenu = createSelectMenu(currentPage);
                    if (newSelectMenu)
                        newComponents.push(newSelectMenu);
                    await response.edit({
                        embeds: [createEmbed(currentPage)],
                        components: newComponents
                    });
                }
            }
        });
        collector.on('end', async () => {
            try {
                await response.edit({ components: [] });
            }
            catch (error) {
                // Message might be deleted
            }
        });
    }
    async handleTokenShop(message) {
        if (!message.guild)
            return;
        const tokenConfig = this.dataManager.getRotatingShopConfig(message.guild.id);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!tokenConfig.enabled) {
            await this.safeReply(message, '❌ The token shop is currently disabled! Server owner can enable it with `?tokenconfig on`');
            return;
        }
        // Check if restock is needed (every hour)
        const now = Date.now();
        const HOUR_MS = 60 * 60 * 1000;
        if (now - tokenConfig.lastRestock >= HOUR_MS || tokenConfig.currentTokens.length === 0) {
            // Restock: randomly select 1-2 tokens for variety
            const allTokenTypes = ['token_mute', 'token_nickname'];
            const shuffled = [...allTokenTypes].sort(() => Math.random() - 0.5);
            const numToSelect = Math.floor(Math.random() * 2) + 1; // 1 or 2 tokens
            const selected = shuffled.slice(0, numToSelect);
            this.dataManager.setRotatingShopConfig(message.guild.id, {
                currentTokens: selected,
                lastRestock: now
            });
            tokenConfig.currentTokens = selected;
            tokenConfig.lastRestock = now;
        }
        const timeUntilRestock = (tokenConfig.lastRestock + HOUR_MS) - now;
        const minutesLeft = Math.floor(timeUntilRestock / 60000);
        const secondsLeft = Math.floor((timeUntilRestock % 60000) / 1000);
        const muteDuration = tokenConfig.muteTokenDuration;
        const nicknameDuration = tokenConfig.nicknameTokenDuration;
        const muteTimeText = muteDuration >= 60000
            ? `${Math.floor(muteDuration / 60000)} minute${Math.floor(muteDuration / 60000) !== 1 ? 's' : ''}`
            : `${Math.floor(muteDuration / 1000)} second${Math.floor(muteDuration / 1000) !== 1 ? 's' : ''}`;
        const nicknameTimeText = nicknameDuration >= 60000
            ? `${Math.floor(nicknameDuration / 60000)} minute${Math.floor(nicknameDuration / 60000) !== 1 ? 's' : ''}`
            : `${Math.floor(nicknameDuration / 1000)} second${Math.floor(nicknameDuration / 1000) !== 1 ? 's' : ''}`;
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('🎫 Rotating Token Shop')
            .setDescription(`💰 **Your Balance:** ${user.balance.toLocaleString()}\n` +
            `🔄 **Next Restock:** \`${minutesLeft}m ${secondsLeft}s\`\n` +
            `📦 **Stock:** ${tokenConfig.currentTokens.length} token${tokenConfig.currentTokens.length !== 1 ? 's' : ''} available (1-2 random per hour)\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
            .setFooter({ text: 'Use ?buy <token name> to purchase | Prices and durations configurable by owner' });
        const tokenFields = [];
        if (tokenConfig.currentTokens.includes('token_mute')) {
            const canAfford = user.balance >= tokenConfig.muteTokenPrice;
            tokenFields.push({
                name: '🔇 Mute Token',
                value: `💰 **Price:** ${tokenConfig.muteTokenPrice.toLocaleString()}\n` +
                    `⏱️ **Duration:** ${muteTimeText}\n` +
                    `🎲 **Bonus:** 22% chance for 10s\n` +
                    `📝 **Effect:** Timeout any user\n` +
                    `${canAfford ? '✅ Available' : '🔒 Locked - Need more currency'}`,
                inline: true
            });
        }
        if (tokenConfig.currentTokens.includes('token_nickname')) {
            const canAfford = user.balance >= tokenConfig.nicknameTokenPrice;
            tokenFields.push({
                name: '📝 Nickname Token',
                value: `💰 **Price:** ${tokenConfig.nicknameTokenPrice.toLocaleString()}\n` +
                    `⏱️ **Duration:** ${nicknameTimeText}\n` +
                    `📝 **Effect:** Change anyone's nickname\n` +
                    `⏮️ **Auto-Revert:** Returns to original\n` +
                    `${canAfford ? '✅ Available' : '🔒 Locked - Need more currency'}`,
                inline: true
            });
        }
        if (tokenFields.length === 0) {
            embed.addFields({
                name: '⚠️ No Tokens Available',
                value: 'Waiting for restock...',
                inline: false
            });
        }
        else {
            embed.addFields(...tokenFields);
        }
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleBuy(message, args) {
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?buy <item name>');
            return;
        }
        const searchTerm = args.join(' ');
        const shopItems = this.dataManager.getDefaultShopItems(message.guild.id);
        const customItems = this.dataManager.getCustomShopItems(message.guild.id);
        const roleItems = this.dataManager.getRoleShopItems(message.guild.id);
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        const tokenConfig = this.dataManager.getRotatingShopConfig(message.guild.id);
        const tokenItems = [];
        if (tokenConfig.enabled) {
            const muteMinutes = Math.floor(tokenConfig.muteTokenDuration / 60000);
            const nicknameMinutes = Math.floor(tokenConfig.nicknameTokenDuration / 60000);
            tokenItems.push({
                id: 'token_mute',
                name: 'Mute Token',
                description: `Timeout a user for ${muteMinutes} minutes`,
                price: tokenConfig.muteTokenPrice,
                emoji: '🔇'
            });
            tokenItems.push({
                id: 'token_nickname',
                name: 'Nickname Token',
                description: `Change a user's nickname for ${nicknameMinutes} minutes`,
                price: tokenConfig.nicknameTokenPrice,
                emoji: '📝'
            });
        }
        // Try to find best match in shop items
        const item = this.findBestMatch(searchTerm, shopItems);
        // Try to find best match in custom items
        const customItem = this.findBestMatch(searchTerm, customItems);
        // Try to find best match in role items
        const roleItem = this.findBestMatch(searchTerm, roleItems.map(r => ({ ...r, name: r.roleName })));
        // Try to find best match in lootboxes
        const lootbox = this.findBestMatch(searchTerm, lootboxes);
        // Try to find best match in tokens
        const token = this.findBestMatch(searchTerm, tokenItems);
        // Determine which item to purchase based on best match
        let selectedItem = null;
        let selectedCustomItem = null;
        let selectedRoleItem = null;
        let selectedLootbox = null;
        let selectedToken = null;
        const candidates = [];
        if (item)
            candidates.push({ type: 'item', data: item });
        if (customItem)
            candidates.push({ type: 'custom', data: customItem });
        if (roleItem)
            candidates.push({ type: 'role', data: roleItem });
        if (lootbox)
            candidates.push({ type: 'lootbox', data: lootbox });
        if (token)
            candidates.push({ type: 'token', data: token });
        if (candidates.length === 0) {
            const allItems = [
                ...shopItems.map(i => i.name),
                ...customItems.map(i => i.name),
                ...lootboxes.map(l => l.name)
            ];
            const suggestions = allItems.slice(0, 3).join(', ');
            await this.safeReply(message, `❌ Item not found! Use \`?shop\` to see available items.\n💡 Available: ${suggestions}`);
            return;
        }
        // Pick the best match
        if (candidates.length === 1) {
            const candidate = candidates[0];
            if (candidate.type === 'item')
                selectedItem = candidate.data;
            else if (candidate.type === 'custom')
                selectedCustomItem = candidate.data;
            else if (candidate.type === 'role')
                selectedRoleItem = candidate.data;
            else if (candidate.type === 'token')
                selectedToken = candidate.data;
            else
                selectedLootbox = candidate.data;
        }
        else {
            // Multiple matches - pick the one with the best name match
            let bestScore = -1;
            let bestCandidate = null;
            for (const candidate of candidates) {
                const name = candidate.data.name.toLowerCase();
                let score = 0;
                if (name === searchTerm.toLowerCase())
                    score = 100;
                else if (name.startsWith(searchTerm.toLowerCase()))
                    score = 80;
                else if (name.includes(searchTerm.toLowerCase()))
                    score = 50;
                if (score > bestScore) {
                    bestScore = score;
                    bestCandidate = candidate;
                }
            }
            if (bestCandidate) {
                if (bestCandidate.type === 'item')
                    selectedItem = bestCandidate.data;
                else if (bestCandidate.type === 'custom')
                    selectedCustomItem = bestCandidate.data;
                else if (bestCandidate.type === 'role')
                    selectedRoleItem = bestCandidate.data;
                else if (bestCandidate.type === 'token')
                    selectedToken = bestCandidate.data;
                else
                    selectedLootbox = bestCandidate.data;
            }
        }
        // Handle token purchase
        if (selectedToken) {
            const tokenData = selectedToken;
            const user = this.dataManager.getUser(message.guild.id, message.author.id);
            const currentTokenConfig = this.dataManager.getRotatingShopConfig(message.guild.id);
            // Verify token is currently available in rotating shop
            if (!currentTokenConfig.enabled) {
                await this.safeReply(message, '❌ Token shop is currently disabled!');
                return;
            }
            if (!currentTokenConfig.currentTokens.includes(tokenData.id)) {
                await this.safeReply(message, `❌ **${tokenData.name}** is not currently available in the rotating shop! Check back after the next restock.`);
                return;
            }
            if (user.balance < tokenData.price) {
                await this.safeReply(message, `❌ Insufficient funds! You need **${tokenData.price.toLocaleString()}** currency but only have **${user.balance.toLocaleString()}**.`);
                return;
            }
            if (!this.dataManager.removeCurrency(message.guild.id, message.author.id, tokenData.price)) {
                await this.safeReply(message, '❌ Transaction failed!');
                return;
            }
            this.dataManager.addToInventory(message.guild.id, message.author.id, tokenData.id);
            const newBalance = this.dataManager.getUser(message.guild.id, message.author.id).balance;
            const timeUntilRestock = (currentTokenConfig.lastRestock + 3600000) - Date.now();
            const minutesLeft = Math.floor(timeUntilRestock / 60000);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('✅ Token Purchased!')
                .setDescription(`${tokenData.emoji} You purchased a **${tokenData.name}**!\n\n📝 ${tokenData.description}\n\n💡 Use \`?use ${tokenData.id.replace('token_', 'token ')} @user\` to activate!\n\n⏰ Shop restocks in **${minutesLeft} minutes**`)
                .setFooter({ text: `💰 New balance: ${newBalance.toLocaleString()} currency` });
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        // Handle role purchase
        if (selectedRoleItem) {
            const roleData = selectedRoleItem;
            const user = this.dataManager.getUser(message.guild.id, message.author.id);
            // Check if user already has the role
            const member = await message.guild.members.fetch(message.author.id);
            if (member.roles.cache.has(roleData.roleId)) {
                await this.safeReply(message, `❌ You already have the **${roleData.roleName}** role!`);
                return;
            }
            // Check if already purchased
            if (this.dataManager.hasUserPurchased(message.guild.id, message.author.id, roleData.id)) {
                await this.safeReply(message, `❌ You've already purchased the **${roleData.roleName}** role!`);
                return;
            }
            if (user.balance < roleData.price) {
                await this.safeReply(message, `❌ Insufficient funds! You need **${roleData.price.toLocaleString()}** currency but only have **${user.balance.toLocaleString()}**.`);
                return;
            }
            if (!this.dataManager.removeCurrency(message.guild.id, message.author.id, roleData.price)) {
                await this.safeReply(message, '❌ Transaction failed!');
                return;
            }
            // Assign the role
            try {
                const role = message.guild.roles.cache.get(roleData.roleId);
                if (role) {
                    await member.roles.add(role);
                    this.dataManager.markItemAsPurchased(message.guild.id, message.author.id, roleData.id);
                    const newBalance = this.dataManager.getUser(message.guild.id, message.author.id).balance;
                    const embed = new discord_js_1.EmbedBuilder()
                        .setColor(role.color || 0x5865F2)
                        .setTitle('✅ Role Purchased!')
                        .setDescription(`🎭 You purchased the **${roleData.roleName}** role!\n\n✨ The role has been assigned to you!`)
                        .setFooter({ text: `💰 New balance: ${newBalance.toLocaleString()} currency` });
                    await this.safeReply(message, { embeds: [embed] });
                    return;
                }
                else {
                    await this.safeReply(message, '❌ Role not found! Please contact an administrator.');
                    // Refund
                    this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, roleData.price);
                    return;
                }
            }
            catch (error) {
                console.error('Error assigning role:', error);
                await this.safeReply(message, '❌ Failed to assign role! Please contact an administrator.');
                // Refund
                this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, roleData.price);
                return;
            }
        }
        // Handle lootbox purchase
        if (selectedLootbox) {
            const lootboxData = selectedLootbox;
            const user = this.dataManager.getUser(message.guild.id, message.author.id);
            if (user.balance < lootboxData.price) {
                await this.safeReply(message, `❌ Insufficient funds! You need **${lootboxData.price.toLocaleString()}** currency but only have **${user.balance.toLocaleString()}**.`);
                return;
            }
            if (lootboxData.items.length === 0) {
                await this.safeReply(message, '❌ This lootbox is empty! Ask an admin to add items to it.');
                return;
            }
            if (!this.dataManager.removeCurrency(message.guild.id, message.author.id, lootboxData.price)) {
                await this.safeReply(message, '❌ Transaction failed!');
                return;
            }
            this.dataManager.addToInventory(message.guild.id, message.author.id, `🎁 ${lootboxData.name}`);
            const newBalance = this.dataManager.getUser(message.guild.id, message.author.id).balance;
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('✅ Lootbox Purchased!')
                .setDescription(`🎁 You purchased **${lootboxData.name}**!\n\n🎒 It has been added to your inventory.\n💡 Use \`?lootbox open ${lootboxData.name}\` to open it!`)
                .setFooter({ text: `💰 New balance: ${newBalance.toLocaleString()} currency` });
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        // Use the selected item
        const finalItem = selectedItem;
        const finalCustomItem = selectedCustomItem;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const price = finalItem ? finalItem.price : finalCustomItem.price;
        const itemName = finalItem ? finalItem.name : finalCustomItem.name;
        const itemEmoji = finalCustomItem ? finalCustomItem.emoji : '⚡';
        const itemId = finalItem ? finalItem.id : finalCustomItem.id;
        const multiPurchase = finalItem ? finalItem.multiPurchase : finalCustomItem.multiPurchase;
        const shopItemData = finalItem;
        // Special handling for boost items - only one boost at a time, no downgrades
        if (finalItem && shopItemData.type === 'boost' && shopItemData.value) {
            // Check if user already has a boost
            if (user.boost > 1) {
                // User has a boost already
                if (shopItemData.value <= user.boost) {
                    await this.safeReply(message, `❌ You already have a **${user.boost}x** boost! You can't downgrade or buy the same boost.\n\n💡 Only higher boosts can be purchased.`);
                    return;
                }
                // Allow upgrade - user wants higher boost
            }
        }
        else {
            // Non-boost items - check one-time purchase restriction
            if (!multiPurchase && this.dataManager.hasUserPurchased(message.guild.id, message.author.id, itemId)) {
                await this.safeReply(message, `❌ You've already purchased **${itemName}**! This is a one-time purchase item.\n\n💡 Server owner can enable multi-purchase with \`?multipurchase ${itemName} on\``);
                return;
            }
        }
        if (user.balance < price) {
            await this.safeReply(message, `❌ Insufficient funds! You need **${price.toLocaleString()}** currency but only have **${user.balance.toLocaleString()}**.`);
            return;
        }
        if (!this.dataManager.removeCurrency(message.guild.id, message.author.id, price)) {
            await this.safeReply(message, '❌ Transaction failed!');
            return;
        }
        const newBalance = this.dataManager.getUser(message.guild.id, message.author.id).balance;
        // Mark item as purchased
        this.dataManager.markItemAsPurchased(message.guild.id, message.author.id, itemId);
        if (finalItem && shopItemData.type === 'boost' && shopItemData.value) {
            this.dataManager.updateUser(message.guild.id, message.author.id, { boost: shopItemData.value });
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x2ECC71)
                .setTitle('✅ Purchase Successful!')
                .setDescription(`🎉 You purchased **${shopItemData.name}**!\n\n⚡ Your currency boost is now **${shopItemData.value}x** 🚀\n💬 You'll now earn **${100 * shopItemData.value}** currency per message!`)
                .setFooter({ text: `💰 New balance: ${newBalance.toLocaleString()} currency` });
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            const fullItemName = finalCustomItem ? `${itemEmoji} ${itemName}` : itemName;
            this.dataManager.addToInventory(message.guild.id, message.author.id, fullItemName);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x2ECC71)
                .setTitle('✅ Purchase Successful!')
                .setDescription(`🎉 You purchased ${itemEmoji} **${itemName}**!\n\n🎒 Check your inventory with \`?inventory\`\n💡 Use \`?use ${itemName}\` to consume it!`)
                .setFooter({ text: `💰 New balance: ${newBalance.toLocaleString()} currency` });
            await this.safeReply(message, { embeds: [embed] });
        }
    }
    async handleInventory(message) {
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xE67E22)
            .setTitle(`🎒 ${message.author.username}'s Inventory`)
            .setDescription(user.inventory.length > 0
            ? `✨ You have **${user.inventory.length}** item(s):\n\n` + user.inventory.map((item, i) => `${i + 1}. ${item}`).join('\n')
            : '📭 Your inventory is empty!\n\n🎲 Open lootboxes to get items!')
            .setFooter({ text: user.inventory.length > 0 ? '🎉 Keep opening lootboxes for more items!' : '💡 Use ?lootboxes to see what you can open!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleCreateLootbox(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can create lootboxes!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?createlootbox <name> <price>');
            return;
        }
        const price = parseInt(args[args.length - 1]);
        const name = args.slice(0, -1).join(' ');
        if (isNaN(price) || price <= 0) {
            await this.safeReply(message, '❌ Please provide a valid positive price!');
            return;
        }
        // Auto-generate ID from name
        const id = name.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Date.now();
        const lootbox = {
            id,
            guildId: message.guild.id,
            name,
            price,
            items: []
        };
        this.dataManager.addLootbox(lootbox);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x3498DB)
            .setTitle('✅ Lootbox Created!')
            .setDescription(`🎁 **${name}** has been created!\n\n💵 Price: **${price.toLocaleString()}** currency\n\n➕ Use \`?addlootboxitem ${name}\` to add items to it!`);
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleAddLootboxItem(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can modify lootboxes!');
            return;
        }
        if (args.length < 3) {
            await this.safeReply(message, 'Usage: ?ali <lootbox name> <item_name> <chance%>');
            return;
        }
        const chance = parseFloat(args[args.length - 1]);
        if (isNaN(chance) || chance <= 0 || chance > 100) {
            await this.safeReply(message, '❌ Please provide a valid chance between 0 and 100!');
            return;
        }
        // Parse lootbox name and item name
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        // Try to find lootbox by testing exact matches first, then fuzzy
        let lootbox = null;
        let lootboxWordCount = 0;
        // First pass: look for exact name matches only
        for (let i = 1; i <= args.length - 2; i++) {
            const searchTerm = args.slice(0, i).join(' ').toLowerCase();
            const exactMatch = lootboxes.find(lb => lb.name.toLowerCase() === searchTerm);
            if (exactMatch) {
                lootbox = exactMatch;
                lootboxWordCount = i;
                break; // Stop at first exact match
            }
        }
        // Second pass: if no exact match, use fuzzy matching on shortest possible match
        if (!lootbox) {
            for (let i = 1; i <= args.length - 2; i++) {
                const searchTerm = args.slice(0, i).join(' ');
                const match = this.findBestMatch(searchTerm, lootboxes);
                if (match) {
                    lootbox = match;
                    lootboxWordCount = i;
                    break; // Stop at first fuzzy match
                }
            }
        }
        if (!lootbox) {
            await this.safeReply(message, '❌ Lootbox not found! Use `?lootboxes` to see available lootboxes.');
            return;
        }
        // Item name is everything between lootbox name and chance percentage
        const itemName = args.slice(lootboxWordCount, -1).join(' ');
        if (!itemName) {
            await this.safeReply(message, '❌ Please provide an item name!');
            return;
        }
        lootbox.items.push({ name: itemName, chance });
        this.dataManager.removeLootbox(message.guild.id, lootbox.id);
        this.dataManager.addLootbox(lootbox);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle('✅ Item Added to Lootbox!')
            .setDescription(`🎁 **${itemName}** with **${chance}%** chance has been added to **${lootbox.name}**! ✨`);
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleListLootboxes(message) {
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (lootboxes.length === 0) {
            await this.safeReply(message, '📭 No lootboxes available in this server yet!\n\nAdmins can create lootboxes with `?createlootbox`');
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xF39C12)
            .setTitle('🎁 Available Lootboxes')
            .setDescription(`💰 **Your balance:** ${user.balance.toLocaleString()} currency\n\n🎲 Use \`?open <lootbox_id>\` to open\n`);
        lootboxes.forEach(lb => {
            const itemsList = lb.items.map(i => `🎁 ${i.name} - **${i.chance}%**`).join('\n') || '📭 Empty';
            const lootboxInfo = `💵 **Price:** \`${lb.price.toLocaleString()}\` currency\n✨ **Possible Items:**\n${itemsList}`;
            embed.addFields({
                name: `🎁 ${lb.name} [${lb.id}]`,
                value: lootboxInfo,
                inline: false
            });
        });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleOpenLootbox(message, args) {
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?open <lootbox_id>');
            return;
        }
        const lootboxId = args[0];
        const lootbox = this.dataManager.getLootbox(message.guild.id, lootboxId);
        if (!lootbox) {
            await this.safeReply(message, '❌ Lootbox not found!');
            return;
        }
        if (lootbox.items.length === 0) {
            await this.safeReply(message, '❌ This lootbox has no items!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (user.balance < lootbox.price) {
            await this.safeReply(message, `❌ Insufficient funds! You need **${lootbox.price}** currency but only have **${user.balance}**.`);
            return;
        }
        if (!this.dataManager.removeCurrency(message.guild.id, message.author.id, lootbox.price)) {
            await this.safeReply(message, '❌ Transaction failed!');
            return;
        }
        const totalChance = lootbox.items.reduce((sum, item) => sum + item.chance, 0);
        const roll = Math.random() * totalChance;
        let currentChance = 0;
        let wonItem = null;
        for (const item of lootbox.items) {
            currentChance += item.chance;
            if (roll <= currentChance) {
                wonItem = item;
                break;
            }
        }
        if (wonItem) {
            this.dataManager.addToInventory(message.guild.id, message.author.id, wonItem.name);
            const newBalance = this.dataManager.getUser(message.guild.id, message.author.id).balance;
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFFD700)
                .setTitle('🎉 Lootbox Opened!')
                .setDescription(`🎁 You opened **${lootbox.name}**!\n\n✨🎊 **You won: ${wonItem.name}** 🎊✨\n\n🎒 The item has been added to your inventory!`)
                .setFooter({ text: `💰 New balance: ${newBalance.toLocaleString()} currency | Keep opening for more! 🎲` });
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ Something went wrong with the lootbox!');
        }
    }
    async handleDeleteLootbox(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can delete lootboxes!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?deletelootbox <lootbox name>');
            return;
        }
        const searchTerm = args.join(' ');
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        const lootbox = this.findBestMatch(searchTerm, lootboxes);
        if (!lootbox) {
            await this.safeReply(message, '❌ Lootbox not found! Use `?lootboxes` to see available lootboxes.');
            return;
        }
        if (this.dataManager.removeLootbox(message.guild.id, lootbox.id)) {
            await this.safeReply(message, `✅ Lootbox **${lootbox.name}** has been deleted!`);
        }
        else {
            await this.safeReply(message, '❌ Failed to delete lootbox!');
        }
    }
    async handleAddItem(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can add shop items!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?additem <name> <price>');
            return;
        }
        const price = parseInt(args[args.length - 1]);
        let name = args.slice(0, -1).join(' ');
        // Remove surrounding quotes if present
        name = name.replace(/^["'](.*)["']$/, '$1');
        if (isNaN(price) || price <= 0) {
            await this.safeReply(message, '❌ Please provide a valid positive price!');
            return;
        }
        const id = name.toLowerCase().replace(/\s+/g, '_');
        const emoji = this.generateEmojiForItem(name);
        const existing = this.dataManager.getCustomShopItem(message.guild.id, id);
        if (existing) {
            await this.safeReply(message, '❌ An item with this name already exists!');
            return;
        }
        this.dataManager.addCustomShopItem({
            id,
            guildId: message.guild.id,
            name,
            price,
            emoji,
            multiPurchase: false
        });
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle('✅ Shop Item Added!')
            .setDescription(`${emoji} **${name}** has been added to the shop!\n\n🆔 ID: \`${id}\`\n💵 Price: **${price.toLocaleString()}** currency\n🔒 One-time purchase (server owner can enable multi-purchase)\n\n💳 Users can now buy it with \`?buy ${name}\``);
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleRemoveItem(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can remove shop items!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?removeitem <item name>');
            return;
        }
        const searchTerm = args.join(' ');
        const customItems = this.dataManager.getCustomShopItems(message.guild.id);
        const item = this.findBestMatch(searchTerm, customItems);
        if (!item) {
            await this.safeReply(message, '❌ Item not found! Use `?shop` to see custom items.');
            return;
        }
        if (this.dataManager.removeCustomShopItem(message.guild.id, item.id)) {
            await this.safeReply(message, `✅ Shop item **${item.name}** has been removed!`);
        }
        else {
            await this.safeReply(message, '❌ Failed to remove item!');
        }
    }
    async handleEditItem(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can edit shop items!');
            return;
        }
        if (args.length < 3) {
            await this.safeReply(message, 'Usage: ?edititem <item name> <name|price> <new_value>');
            return;
        }
        const field = args[args.length - 2].toLowerCase();
        const value = args[args.length - 1];
        const searchTerm = args.slice(0, -2).join(' ');
        if (!value || (field !== 'name' && field !== 'price')) {
            await this.safeReply(message, '❌ Usage: ?edititem <item name> <name|price> <new_value>');
            return;
        }
        const customItems = this.dataManager.getCustomShopItems(message.guild.id);
        const item = this.findBestMatch(searchTerm, customItems);
        if (!item) {
            await this.safeReply(message, '❌ Item not found! Only custom items can be edited.');
            return;
        }
        if (field === 'name') {
            if (this.dataManager.updateCustomShopItem(message.guild.id, item.id, { name: value })) {
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(0x2ECC71)
                    .setTitle('✅ Item Updated!')
                    .setDescription(`${item.emoji} **${item.name}**\n\n📝 Name changed to: **${value}**`);
                await this.safeReply(message, { embeds: [embed] });
            }
        }
        else if (field === 'price') {
            const newPrice = parseInt(value);
            if (isNaN(newPrice) || newPrice <= 0) {
                await this.safeReply(message, '❌ Please provide a valid positive price!');
                return;
            }
            if (this.dataManager.updateCustomShopItem(message.guild.id, item.id, { price: newPrice })) {
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(0x2ECC71)
                    .setTitle('✅ Item Updated!')
                    .setDescription(`${item.emoji} **${item.name}**\n\n💵 Price changed to: **${newPrice.toLocaleString()}** currency`);
                await this.safeReply(message, { embeds: [embed] });
            }
        }
    }
    async handleEditLootbox(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can edit lootboxes!');
            return;
        }
        if (args.length < 3) {
            await this.safeReply(message, 'Usage: ?eli <lootbox name> <name|price> <new_value>');
            return;
        }
        const field = args[args.length - 2].toLowerCase();
        const value = args[args.length - 1];
        const searchTerm = args.slice(0, -2).join(' ');
        if (!value || (field !== 'name' && field !== 'price')) {
            await this.safeReply(message, '❌ Usage: ?eli <lootbox name> <name|price> <new_value>');
            return;
        }
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        const lootbox = this.findBestMatch(searchTerm, lootboxes);
        if (!lootbox) {
            await this.safeReply(message, '❌ Lootbox not found! Use `?lootboxes` to see available lootboxes.');
            return;
        }
        if (field === 'name') {
            if (this.dataManager.updateLootbox(message.guild.id, lootbox.id, { name: value })) {
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(0x2ECC71)
                    .setTitle('✅ Lootbox Updated!')
                    .setDescription(`🎁 **${lootbox.name}**\n\n📝 Name changed to: **${value}**`);
                await this.safeReply(message, { embeds: [embed] });
            }
        }
        else if (field === 'price') {
            const newPrice = parseInt(value);
            if (isNaN(newPrice) || newPrice <= 0) {
                await this.safeReply(message, '❌ Please provide a valid positive price!');
                return;
            }
            if (this.dataManager.updateLootbox(message.guild.id, lootbox.id, { price: newPrice })) {
                const embed = new discord_js_1.EmbedBuilder()
                    .setColor(0x2ECC71)
                    .setTitle('✅ Lootbox Updated!')
                    .setDescription(`🎁 **${lootbox.name}**\n\n💵 Price changed to: **${newPrice.toLocaleString()}** currency`);
                await this.safeReply(message, { embeds: [embed] });
            }
        }
    }
    async handleRemoveLootboxItem(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can modify lootboxes!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?rli <lootbox name> <item_name>');
            return;
        }
        // Try to find the lootbox first using fuzzy matching on the first few words
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        let lootbox = null;
        let itemStartIndex = 1;
        // Try matching with progressively more words
        for (let i = 1; i <= args.length - 1; i++) {
            const searchTerm = args.slice(0, i).join(' ');
            const match = this.findBestMatch(searchTerm, lootboxes);
            if (match) {
                lootbox = match;
                itemStartIndex = i;
            }
        }
        if (!lootbox) {
            await this.safeReply(message, '❌ Lootbox not found! Use `?lootboxes` to see available lootboxes.');
            return;
        }
        const itemName = args.slice(itemStartIndex).join(' ');
        if (!itemName) {
            await this.safeReply(message, '❌ Please provide an item name!');
            return;
        }
        if (this.dataManager.removeLootboxItem(message.guild.id, lootbox.id, itemName)) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x2ECC71)
                .setTitle('✅ Item Removed!')
                .setDescription(`🎁 **${lootbox.name}**\n\n🗑️ Removed item: **${itemName}**`);
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ Item not found in this lootbox!');
        }
    }
    async handleAddManager(message, args) {
        if (!message.guild) {
            await this.safeReply(message, '❌ This command can only be used in a server!');
            return;
        }
        if (!message.guild.ownerId || message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can add managers!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?addmanager <@user>');
            return;
        }
        const mentionedUser = message.mentions.users.first();
        if (!mentionedUser) {
            await this.safeReply(message, '❌ Please mention a user to add as manager!');
            return;
        }
        if (mentionedUser.id === message.author.id) {
            await this.safeReply(message, '❌ You are already the server owner!');
            return;
        }
        if (mentionedUser.bot) {
            await this.safeReply(message, '❌ Bots cannot be managers!');
            return;
        }
        if (this.dataManager.addManager(message.guild.id, mentionedUser.id)) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x2ECC71)
                .setTitle('✅ Manager Added!')
                .setDescription(`👤 **${mentionedUser.username}** is now a manager!\n\n⚙️ They can now use all owner commands.`);
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ This user is already a manager!');
        }
    }
    async handleRemoveManager(message, args) {
        if (!message.guild) {
            await this.safeReply(message, '❌ This command can only be used in a server!');
            return;
        }
        if (!message.guild.ownerId || message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can remove managers!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?removemanager <@user>');
            return;
        }
        const mentionedUser = message.mentions.users.first();
        if (!mentionedUser) {
            await this.safeReply(message, '❌ Please mention a user to remove from managers!');
            return;
        }
        if (this.dataManager.removeManager(message.guild.id, mentionedUser.id)) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xE74C3C)
                .setTitle('✅ Manager Removed!')
                .setDescription(`👤 **${mentionedUser.username}** is no longer a manager.`);
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ This user is not a manager!');
        }
    }
    async handleListManagers(message) {
        if (!message.guild) {
            await this.safeReply(message, '❌ This command can only be used in a server!');
            return;
        }
        if (!message.guild.ownerId || message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can view managers!');
            return;
        }
        const managers = this.dataManager.getManagers(message.guild.id);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x3498DB)
            .setTitle('👥 Server Managers')
            .setDescription(managers.length > 0
            ? `✨ Current managers:\n\n` + managers.map((id, i) => `${i + 1}. <@${id}>`).join('\n')
            : '📭 No managers assigned yet!\n\n💡 Use `?addmanager @user` to add one!')
            .setFooter({ text: 'Managers can use all owner commands' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleLootboxCommand(message, args) {
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: `?lootbox open <name>` or `?lootbox open all`');
            return;
        }
        const subcommand = args[0].toLowerCase();
        if (subcommand === 'open') {
            if (args.length < 2) {
                await this.safeReply(message, 'Usage: `?lootbox open <name>` or `?lootbox open all`');
                return;
            }
            const target = args.slice(1).join(' ').toLowerCase();
            if (target === 'all') {
                await this.handleOpenAllLootboxes(message);
            }
            else {
                await this.handleOpenLootboxByName(message, args.slice(1).join(' '));
            }
        }
        else {
            await this.safeReply(message, '❌ Unknown subcommand! Use `?lootbox open <name>` or `?lootbox open all`');
        }
    }
    async handleOpenLootboxByName(message, searchTerm) {
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        if (lootboxes.length === 0) {
            await this.safeReply(message, '❌ No lootboxes available! Ask an admin to create some.');
            return;
        }
        const lootbox = this.findBestMatch(searchTerm, lootboxes);
        if (!lootbox) {
            const suggestions = lootboxes.slice(0, 3).map(l => l.name).join(', ');
            await this.safeReply(message, `❌ Lootbox not found!\n\n💡 Available lootboxes: ${suggestions}\n\nUse \`?lootboxes\` to see all lootboxes.`);
            return;
        }
        const lootboxInInventory = `🎁 ${lootbox.name}`;
        const inventoryIndex = user.inventory.indexOf(lootboxInInventory);
        if (inventoryIndex === -1) {
            await this.safeReply(message, `❌ You don't have **${lootbox.name}** in your inventory!\n\n💡 Buy it first with \`?buy ${lootbox.name}\``);
            return;
        }
        if (lootbox.items.length === 0) {
            await this.safeReply(message, '❌ This lootbox is empty! Ask an admin to add items to it.');
            return;
        }
        user.inventory.splice(inventoryIndex, 1);
        const totalChance = lootbox.items.reduce((sum, item) => sum + item.chance, 0);
        const roll = Math.random() * totalChance;
        let currentChance = 0;
        let wonItem = null;
        for (const item of lootbox.items) {
            currentChance += item.chance;
            if (roll <= currentChance) {
                wonItem = item;
                break;
            }
        }
        if (wonItem) {
            this.dataManager.addToInventory(message.guild.id, message.author.id, wonItem.name);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFFD700)
                .setTitle('🎉 Lootbox Opened!')
                .setDescription(`🎁 You opened **${lootbox.name}**!\n\n✨🎊 **You won: ${wonItem.name}** 🎊✨\n\n🎒 The item has been added to your inventory!`)
                .setFooter({ text: `Keep opening for more! 🎲` });
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ Something went wrong with the lootbox!');
        }
    }
    async handleOpenAllLootboxes(message) {
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        if (lootboxes.length === 0) {
            await this.safeReply(message, '❌ No lootboxes available! Ask an admin to create some.');
            return;
        }
        const lootboxesInInventory = [];
        for (const lootbox of lootboxes) {
            const lootboxItem = `🎁 ${lootbox.name}`;
            if (user.inventory.includes(lootboxItem) && lootbox.items.length > 0) {
                lootboxesInInventory.push({ lootbox, inventoryItem: lootboxItem });
            }
        }
        if (lootboxesInInventory.length === 0) {
            await this.safeReply(message, `❌ You don't have any lootboxes in your inventory!\n\n💡 Buy some with \`?buy <lootbox_name>\` or use \`?shop\` to see what's available.`);
            return;
        }
        const openedBoxes = [];
        for (const { lootbox, inventoryItem } of lootboxesInInventory) {
            const currentUser = this.dataManager.getUser(message.guild.id, message.author.id);
            const inventoryIndex = currentUser.inventory.indexOf(inventoryItem);
            if (inventoryIndex === -1) {
                continue;
            }
            currentUser.inventory.splice(inventoryIndex, 1);
            const totalChance = lootbox.items.reduce((sum, item) => sum + item.chance, 0);
            const roll = Math.random() * totalChance;
            let currentChance = 0;
            let wonItem = null;
            for (const item of lootbox.items) {
                currentChance += item.chance;
                if (roll <= currentChance) {
                    wonItem = item;
                    break;
                }
            }
            if (wonItem) {
                this.dataManager.addToInventory(message.guild.id, message.author.id, wonItem.name);
                openedBoxes.push({ name: lootbox.name, item: wonItem.name });
            }
        }
        if (openedBoxes.length === 0) {
            await this.safeReply(message, '❌ No lootboxes could be opened!');
            return;
        }
        const itemsList = openedBoxes.map((box, i) => `${i + 1}. 🎁 **${box.name}** → ✨ ${box.item}`).join('\n');
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle('🎊 Mass Lootbox Opening!')
            .setDescription(`🎉 You opened **${openedBoxes.length}** lootbox${openedBoxes.length !== 1 ? 'es' : ''}!\n\n${itemsList}`)
            .setFooter({ text: `All items added to inventory! 🎒` });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleGiftLootbox(message, args) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can gift lootboxes!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: `?giftlootbox @user <lootbox_name>`');
            return;
        }
        const targetUser = message.mentions.users.first();
        if (!targetUser) {
            await this.safeReply(message, '❌ Please mention a valid user!');
            return;
        }
        if (targetUser.bot) {
            await this.safeReply(message, '❌ You cannot gift lootboxes to bots!');
            return;
        }
        const lootboxName = args.slice(1).join(' ');
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        if (lootboxes.length === 0) {
            await this.safeReply(message, '❌ No lootboxes available! Create some first with `?createlootbox`.');
            return;
        }
        const lootbox = this.findBestMatch(lootboxName, lootboxes);
        if (!lootbox) {
            const suggestions = lootboxes.slice(0, 3).map(l => l.name).join(', ');
            await this.safeReply(message, `❌ Lootbox not found!\n\n💡 Available lootboxes: ${suggestions}`);
            return;
        }
        if (lootbox.items.length === 0) {
            await this.safeReply(message, '❌ This lootbox is empty! Add items to it first.');
            return;
        }
        this.dataManager.addToInventory(message.guild.id, targetUser.id, `🎁 ${lootbox.name}`);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('🎁 Lootbox Gifted!')
            .setDescription(`✨ ${message.author} gifted **${lootbox.name}** to ${targetUser}!\n\n🎒 It has been added to their inventory.\n💡 They can open it with \`?lootbox open ${lootbox.name}\``)
            .setFooter({ text: `Gifted by ${message.author.username} | Free gift - no currency spent! 💝` });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleAFK(message) {
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (user.afkStartTime) {
            await this.safeReply(message, '❌ You are already AFK!');
            return;
        }
        user.afkStartTime = Date.now();
        this.dataManager.updateUser(message.guild.id, message.author.id, { afkStartTime: user.afkStartTime });
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x95A5A6)
            .setTitle('💤 AFK Mode Activated')
            .setDescription(`😴 ${message.author.username} is now AFK!\n\n💰 You'll earn **5 currency/second** while away.\n\n💡 Send any message to return and collect your earnings!`)
            .setFooter({ text: 'AFK earnings are not affected by boost multipliers' });
        await this.safeReply(message, { embeds: [embed] });
    }
    checkAFKReturn(guildId, userId) {
        const user = this.dataManager.getUser(guildId, userId);
        if (!user.afkStartTime) {
            return { wasAFK: false, earned: 0, duration: 0 };
        }
        const afkDuration = Math.floor((Date.now() - user.afkStartTime) / 1000);
        const earnedAmount = afkDuration * 5;
        user.balance += earnedAmount;
        user.afkStartTime = undefined;
        this.dataManager.updateUser(guildId, userId, { afkStartTime: undefined });
        return { wasAFK: true, earned: earnedAmount, duration: afkDuration };
    }
    async handleDeleteAllItems(message) {
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can delete all items!');
            return;
        }
        const customItems = this.dataManager.getCustomShopItems(message.guild.id);
        const lootboxes = this.dataManager.getLootboxes(message.guild.id);
        const roleItems = this.dataManager.getRoleShopItems(message.guild.id);
        const rotatingItems = this.dataManager.getRotatingShopItems(message.guild.id);
        if (customItems.length === 0 && lootboxes.length === 0 && roleItems.length === 0 && rotatingItems.length === 0) {
            await this.safeReply(message, '❌ There are no custom items, roles, or lootboxes to delete!');
            return;
        }
        for (const item of customItems) {
            this.dataManager.removeCustomShopItem(message.guild.id, item.id);
        }
        for (const lootbox of lootboxes) {
            this.dataManager.removeLootbox(message.guild.id, lootbox.id);
        }
        for (const roleItem of roleItems) {
            this.dataManager.removeRoleShopItem(message.guild.id, roleItem.roleId);
        }
        for (const rotatingItem of rotatingItems) {
            this.dataManager.removeRotatingShopItem(message.guild.id, rotatingItem.id);
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xE74C3C)
            .setTitle('🗑️ All Items Deleted!')
            .setDescription(`✅ Successfully deleted:\n\n` +
            `🛍️ **${customItems.length}** custom shop item(s)\n` +
            `🎁 **${lootboxes.length}** lootbox(es)\n` +
            `🎭 **${roleItems.length}** role shop item(s)\n` +
            `🔄 **${rotatingItems.length}** rotating shop item(s)\n\n` +
            `💡 Default shop items (boosts) are still available.`)
            .setFooter({ text: 'This action cannot be undone!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleBan(message, args) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can ban users!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?ban <@user>');
            return;
        }
        const targetUser = message.mentions.users.first();
        if (!targetUser) {
            await this.safeReply(message, '❌ Please mention a valid user!');
            return;
        }
        if (targetUser.id === message.author.id) {
            await this.safeReply(message, '❌ You cannot ban yourself!');
            return;
        }
        if (this.dataManager.banUser(message.guild.id, targetUser.id)) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xE74C3C)
                .setTitle('🚫 User Banned')
                .setDescription(`${targetUser} has been banned from using this bot.\n\n💡 Use \`?unban @user\` to remove the ban.`);
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ User is already banned!');
        }
    }
    async handleUnban(message, args) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can unban users!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?unban <@user>');
            return;
        }
        const targetUser = message.mentions.users.first();
        if (!targetUser) {
            await this.safeReply(message, '❌ Please mention a valid user!');
            return;
        }
        if (this.dataManager.unbanUser(message.guild.id, targetUser.id)) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x2ECC71)
                .setTitle('✅ User Unbanned')
                .setDescription(`${targetUser} can now use this bot again.`);
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ User is not banned!');
        }
    }
    async handleClearInventory(message, args) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can clear inventories!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?clearinventory <@user>');
            return;
        }
        const targetUser = message.mentions.users.first();
        if (!targetUser) {
            await this.safeReply(message, '❌ Please mention a valid user!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, targetUser.id);
        const itemCount = user.inventory.length;
        const balance = user.balance;
        if (itemCount === 0 && balance === 0) {
            await this.safeReply(message, `❌ ${targetUser.username} already has no items or currency!`);
            return;
        }
        this.dataManager.clearInventory(message.guild.id, targetUser.id);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xE67E22)
            .setTitle('🗑️ User Reset')
            .setDescription(`**${targetUser.username}** has been reset:\n\n💰 Currency: \`${balance.toLocaleString()}\` → \`0\`\n🎒 Items: \`${itemCount}\` → \`0\``)
            .setFooter({ text: 'This action cannot be undone!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleMultiPurchase(message, args) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can configure multi-purchase settings!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?multipurchase <item name> <on|off>');
            return;
        }
        const setting = args.pop()?.toLowerCase();
        if (setting !== 'on' && setting !== 'off') {
            await this.safeReply(message, '❌ Please specify either `on` or `off`!');
            return;
        }
        const searchTerm = args.join(' ');
        const customItems = this.dataManager.getCustomShopItems(message.guild.id);
        const defaultItems = this.dataManager.getDefaultShopItems(message.guild.id);
        const customItem = this.findBestMatch(searchTerm, customItems);
        const defaultItem = this.findBestMatch(searchTerm, defaultItems);
        const item = customItem || defaultItem;
        const itemId = item?.id;
        if (!item || !itemId) {
            await this.safeReply(message, '❌ Item not found! Use `?shop` to see available items.');
            return;
        }
        const multiPurchase = setting === 'on';
        if (this.dataManager.setItemMultiPurchase(message.guild.id, itemId, multiPurchase)) {
            const itemEmoji = customItem ? customItem.emoji : '⚡';
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(multiPurchase ? 0x2ECC71 : 0xE67E22)
                .setTitle('⚙️ Multi-Purchase Updated')
                .setDescription(`${itemEmoji} **${item.name}**\n\n${multiPurchase ? '✅ Multi-purchase **enabled**' : '🔒 Multi-purchase **disabled**'}\n\nUsers can ${multiPurchase ? 'now buy this item multiple times' : 'only buy this item once'}.`);
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ Failed to update item settings!');
        }
    }
    async handleToggleCoinflip(message) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can toggle coinflip!');
            return;
        }
        const currentStatus = this.dataManager.isCoinflipEnabled(message.guild.id);
        const newStatus = !currentStatus;
        this.dataManager.setCoinflipEnabled(message.guild.id, newStatus);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(newStatus ? 0x2ECC71 : 0xE74C3C)
            .setTitle('🎲 Coinflip Status Updated')
            .setDescription(`${newStatus ? '✅ **Coinflip is now ENABLED**' : '🔒 **Coinflip is now DISABLED**'}\n\n` +
            `${newStatus ? 'Users can now gamble with ?coinflip' : 'Users can no longer use ?coinflip'}`)
            .setFooter({ text: newStatus ? 'Happy gambling!' : 'Gambling disabled in this server' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleResetServer(message) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can reset the server!');
            return;
        }
        const allUsers = this.dataManager.getAllUsers(message.guild.id);
        const userCount = Object.keys(allUsers).length;
        if (userCount === 0) {
            await this.safeReply(message, '❌ There are no users to reset in this server!');
            return;
        }
        const confirmEmbed = new discord_js_1.EmbedBuilder()
            .setColor(0xE74C3C)
            .setTitle('⚠️ RESET SERVER - CONFIRMATION REQUIRED')
            .setDescription(`🚨 **WARNING:** This will permanently delete ALL user data in this server!\n\n` +
            `**What will be reset:**\n` +
            `💰 All balances (${userCount} users)\n` +
            `📦 All inventories\n` +
            `⚡ All boosts\n` +
            `📊 All message counts\n` +
            `🎯 All streaks and cooldowns\n` +
            `📜 All purchase history\n\n` +
            `**Type \`CONFIRM RESET\` within 30 seconds to proceed.**`)
            .setFooter({ text: '⚠️ THIS ACTION CANNOT BE UNDONE!' });
        await this.safeReply(message, { embeds: [confirmEmbed] });
        const filter = (m) => m.author.id === message.author.id && m.content === 'CONFIRM RESET';
        try {
            const channel = message.channel;
            if (!('awaitMessages' in channel))
                return;
            const collected = await channel.awaitMessages({
                filter,
                max: 1,
                time: 30000,
                errors: ['time']
            });
            if (collected.size > 0) {
                this.dataManager.resetAllUsers(message.guild.id);
                const successEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0x2ECC71)
                    .setTitle('✅ Server Reset Complete!')
                    .setDescription(`🗑️ **Successfully reset ${userCount} users**\n\n` +
                    `All user progress has been wiped from this server.\n` +
                    `Users can start fresh with ?balance or by sending messages!`)
                    .setFooter({ text: 'Server reset completed successfully!' });
                await this.safeReply(message, { embeds: [successEmbed] });
            }
        }
        catch (error) {
            const cancelEmbed = new discord_js_1.EmbedBuilder()
                .setColor(0x95A5A6)
                .setTitle('❌ Server Reset Cancelled')
                .setDescription('Reset timed out or was cancelled. No data was deleted.')
                .setFooter({ text: 'Server data remains unchanged' });
            await this.safeReply(message, { embeds: [cancelEmbed] });
        }
    }
    async handleUse(message, args) {
        if (!message.guild)
            return;
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?use <item name>');
            return;
        }
        // Check if it's a token command
        if (args[0].toLowerCase() === 'token') {
            if (args.length < 2) {
                await this.safeReply(message, '❌ Usage: `?use token mute @user` or `?use token changename @user <new name>`');
                return;
            }
            const tokenType = args[1].toLowerCase();
            if (tokenType === 'mute') {
                await this.handleTokenMute(message, args.slice(2));
                return;
            }
            else if (tokenType === 'changename' || tokenType === 'nickname') {
                await this.handleTokenChangeName(message, args.slice(2));
                return;
            }
            else {
                await this.safeReply(message, '❌ Invalid token type! Use `mute` or `changename`');
                return;
            }
        }
        const searchTerm = args.join(' ');
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (user.inventory.length === 0) {
            await this.safeReply(message, '❌ Your inventory is empty! Buy items from the shop first.');
            return;
        }
        // Find best matching item in inventory
        let bestMatch = null;
        let bestScore = 0;
        for (const item of user.inventory) {
            const itemName = item.replace(/^[^\s]+\s/, '').toLowerCase(); // Remove emoji prefix
            const search = searchTerm.toLowerCase();
            let score = 0;
            if (itemName === search)
                score = 1000;
            else if (itemName.includes(search))
                score = 500;
            else if (search.includes(itemName))
                score = 300;
            if (score > bestScore) {
                bestScore = score;
                bestMatch = item;
            }
        }
        if (!bestMatch || bestScore === 0) {
            await this.safeReply(message, `❌ Item not found in your inventory!\n\n💡 Use \`?inventory\` to see your items.`);
            return;
        }
        // Remove item from inventory
        if (this.dataManager.removeFromInventory(message.guild.id, message.author.id, bestMatch)) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x3498DB)
                .setTitle('✅ Item Used!')
                .setDescription(`🎉 You used: **${bestMatch}**\n\n🎒 It has been removed from your inventory.`)
                .setFooter({ text: `Items remaining: ${user.inventory.length - 1}` });
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            await this.safeReply(message, '❌ Failed to use item!');
        }
    }
    async handleTokenMute(message, args) {
        if (!message.guild)
            return;
        const targetUser = message.mentions.users.first();
        if (!targetUser) {
            await this.safeReply(message, '❌ Please mention a user to mute! Usage: `?use token mute @user`');
            return;
        }
        if (targetUser.id === message.author.id) {
            await this.safeReply(message, '❌ You cannot mute yourself!');
            return;
        }
        if (targetUser.bot) {
            await this.safeReply(message, '❌ You cannot mute bots!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.inventory.includes('token_mute')) {
            await this.safeReply(message, '❌ You don\'t have a Mute Token! Buy one from the shop first.');
            return;
        }
        const tokenConfig = this.dataManager.getRotatingShopConfig(message.guild.id);
        let duration = tokenConfig.muteTokenDuration;
        // 22% chance for 10 seconds instead of 5 seconds
        const isLongerDuration = Math.random() < 0.22;
        if (isLongerDuration && duration === 5000) {
            duration = 10000;
        }
        const durationText = duration >= 60000
            ? `${Math.floor(duration / 60000)} minute${Math.floor(duration / 60000) !== 1 ? 's' : ''}`
            : `${Math.floor(duration / 1000)} second${Math.floor(duration / 1000) !== 1 ? 's' : ''}`;
        try {
            const member = await message.guild.members.fetch(targetUser.id);
            await member.timeout(duration, `Muted by ${message.author.tag} using Mute Token`);
            this.dataManager.removeFromInventory(message.guild.id, message.author.id, 'token_mute');
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(isLongerDuration ? 0xFF6600 : 0xFF0000)
                .setTitle(isLongerDuration ? '🔇 Mute Token Activated! 🎰 BONUS!' : '🔇 Mute Token Activated!')
                .setDescription(`✅ ${targetUser} has been timed out for **${durationText}**!\n\n⏱️ Expires: <t:${Math.floor((Date.now() + duration) / 1000)}:R>${isLongerDuration ? '\n\n🎲 **Lucky!** You got a bonus duration!' : ''}`)
                .setFooter({ text: `Activated by ${message.author.tag}` });
            await this.safeReply(message, { embeds: [embed] });
        }
        catch (error) {
            await this.safeReply(message, '❌ Failed to timeout user! I may not have permission or the user may have a higher role than me.');
        }
    }
    async handleTokenChangeName(message, args) {
        if (!message.guild)
            return;
        const targetUser = message.mentions.users.first();
        if (!targetUser) {
            await this.safeReply(message, '❌ Please mention a user! Usage: `?use token changename @user <new name>`');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, '❌ Please provide a new nickname! Usage: `?use token changename @user <new name>`');
            return;
        }
        if (targetUser.bot) {
            await this.safeReply(message, '❌ You cannot change bot nicknames!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.inventory.includes('token_nickname')) {
            await this.safeReply(message, '❌ You don\'t have a Nickname Token! Buy one from the shop first.');
            return;
        }
        const newNickname = args.slice(1).join(' ');
        if (newNickname.length > 32) {
            await this.safeReply(message, '❌ Nickname must be 32 characters or less!');
            return;
        }
        const tokenConfig = this.dataManager.getRotatingShopConfig(message.guild.id);
        const duration = tokenConfig.nicknameTokenDuration;
        const durationText = duration >= 60000
            ? `${Math.floor(duration / 60000)} minute${Math.floor(duration / 60000) !== 1 ? 's' : ''}`
            : `${Math.floor(duration / 1000)} second${Math.floor(duration / 1000) !== 1 ? 's' : ''}`;
        try {
            const member = await message.guild.members.fetch(targetUser.id);
            const originalNickname = member.nickname || member.user.username;
            await member.setNickname(newNickname);
            this.dataManager.removeFromInventory(message.guild.id, message.author.id, 'token_nickname');
            const effectId = `${message.guild.id}-${targetUser.id}-${Date.now()}`;
            this.dataManager.addActiveEffect({
                id: effectId,
                guildId: message.guild.id,
                targetUserId: targetUser.id,
                type: 'nickname',
                appliedBy: message.author.id,
                expiresAt: Date.now() + duration,
                originalNickname: originalNickname
            });
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('📝 Nickname Token Activated!')
                .setDescription(`✅ Changed ${targetUser}'s nickname to **${newNickname}**!\n\n⏱️ Will revert in **${durationText}**\n🔙 Original: **${originalNickname}**`)
                .setFooter({ text: `Activated by ${message.author.tag}` });
            await this.safeReply(message, { embeds: [embed] });
            setTimeout(async () => {
                try {
                    const stillMember = await message.guild.members.fetch(targetUser.id);
                    await stillMember.setNickname(originalNickname);
                    this.dataManager.removeActiveEffect(effectId);
                }
                catch (error) {
                    this.dataManager.removeActiveEffect(effectId);
                }
            }, duration);
        }
        catch (error) {
            await this.safeReply(message, '❌ Failed to change nickname! I may not have permission or the user may have a higher role than me.');
        }
    }
    async handleLeaderboard(message) {
        if (!message.guild)
            return;
        const guildData = this.dataManager.getAllUsers(message.guild.id);
        const users = Object.values(guildData);
        const sorted = users.sort((a, b) => b.balance - a.balance).slice(0, 10);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle('🏆 Server Leaderboard - Top 10')
            .setDescription(sorted.length > 0
            ? sorted.map((user, index) => {
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
                return `${medal} <@${user.userId}> - **${user.balance.toLocaleString()}** 💰 (${user.boost}x boost)`;
            }).join('\n')
            : 'No users yet! Start earning currency to appear on the leaderboard!')
            .setFooter({ text: 'Keep earning to climb the ranks!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleDaily(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        const DAY_MS = 24 * 60 * 60 * 1000;
        if (user.lastDaily && now - user.lastDaily < DAY_MS) {
            const timeLeft = DAY_MS - (now - user.lastDaily);
            const hours = Math.floor(timeLeft / (60 * 60 * 1000));
            const minutes = Math.floor((timeLeft % (60 * 60 * 1000)) / (60 * 1000));
            await this.safeReply(message, `⏰ Daily reward already claimed!\n\nCome back in **${hours}h ${minutes}m**`);
            return;
        }
        // Calculate streak
        const lastClaim = user.lastStreakClaim || 0;
        const daysSinceLastClaim = (now - lastClaim) / DAY_MS;
        let streak = user.dailyStreak || 0;
        if (daysSinceLastClaim <= 1.5) {
            streak += 1;
        }
        else {
            streak = 1;
        }
        const baseReward = 1000;
        const streakBonus = Math.min(streak * 100, 2000);
        const totalReward = baseReward + streakBonus;
        user.lastDaily = now;
        user.dailyStreak = streak;
        user.lastStreakClaim = now;
        this.dataManager.addCurrency(message.guild.id, message.author.id, totalReward);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle('🎁 Daily Reward Claimed!')
            .setDescription(`✨ **Base reward:** ${baseReward.toLocaleString()} 💰\n` +
            `🔥 **Streak bonus:** ${streakBonus.toLocaleString()} 💰 (${streak} day${streak > 1 ? 's' : ''})\n\n` +
            `💵 **Total earned:** ${totalReward.toLocaleString()} 💰\n` +
            `💰 **New balance:** ${(user.balance + totalReward).toLocaleString()}`)
            .setFooter({ text: `Come back tomorrow to keep your streak! 🔥` });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleWork(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        const HOUR_MS = 60 * 60 * 1000;
        if (user.lastWork && now - user.lastWork < HOUR_MS) {
            const timeLeft = HOUR_MS - (now - user.lastWork);
            const minutes = Math.floor(timeLeft / (60 * 1000));
            await this.safeReply(message, `⏰ You're tired! Rest for **${minutes} minute(s)** before working again.`);
            return;
        }
        const jobs = [
            { name: 'delivering packages', min: 100, max: 300 },
            { name: 'streaming', min: 150, max: 400 },
            { name: 'coding a website', min: 200, max: 500 },
            { name: 'mining crypto', min: 250, max: 600 },
            { name: 'trading stocks', min: 300, max: 700 }
        ];
        const job = jobs[Math.floor(Math.random() * jobs.length)];
        const reward = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min;
        user.lastWork = now;
        this.dataManager.addCurrency(message.guild.id, message.author.id, reward);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x3498DB)
            .setTitle('💼 Work Complete!')
            .setDescription(`You spent an hour **${job.name}** and earned **${reward.toLocaleString()}** 💰!\n\n💰 **New balance:** ${(user.balance + reward).toLocaleString()}`)
            .setFooter({ text: 'Come back in 1 hour to work again!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleCoinflip(message, args) {
        if (!message.guild)
            return;
        if (!this.dataManager.isCoinflipEnabled(message.guild.id)) {
            await this.safeReply(message, '❌ Coinflip is currently disabled in this server!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?coinflip <amount> <heads|tails>');
            return;
        }
        const amount = parseInt(args[0]);
        const choice = args[1].toLowerCase();
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(amount) || amount <= 0) {
            await this.safeReply(message, '❌ Please provide a valid positive amount!');
            return;
        }
        if (choice !== 'heads' && choice !== 'tails' && choice !== 'h' && choice !== 't') {
            await this.safeReply(message, '❌ Please choose **heads** or **tails** (or **h**/**t**)!');
            return;
        }
        if (amount > user.balance) {
            await this.safeReply(message, `❌ Insufficient funds! You only have **${user.balance.toLocaleString()}** 💰`);
            return;
        }
        // Normalize choice
        const userChoice = (choice === 'h' || choice === 'heads') ? 'HEADS' : 'TAILS';
        // Flip the coin
        const result = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
        const won = userChoice === result;
        if (won) {
            this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, amount);
            const updatedUser = this.dataManager.getUser(message.guild.id, message.author.id);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x2ECC71)
                .setTitle('🪙 Coinflip - YOU WON!')
                .setDescription(`🎯 **Your choice:** ${userChoice}\n` +
                `🪙 **Result:** ${result}\n\n` +
                `🎉 You guessed correctly!\n\n` +
                `💰 **Won:** +${amount.toLocaleString()}\n` +
                `💵 **New balance:** ${updatedUser.balance.toLocaleString()}`)
                .setFooter({ text: 'Lucky! Try again? Boosts don\'t apply to gambling!' });
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            this.dataManager.removeCurrency(message.guild.id, message.author.id, amount);
            const updatedUser = this.dataManager.getUser(message.guild.id, message.author.id);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xE74C3C)
                .setTitle('🪙 Coinflip - YOU LOST!')
                .setDescription(`🎯 **Your choice:** ${userChoice}\n` +
                `🪙 **Result:** ${result}\n\n` +
                `😢 Wrong guess!\n\n` +
                `❌ **Lost:** -${amount.toLocaleString()}\n` +
                `💰 **New balance:** ${updatedUser.balance.toLocaleString()}`)
                .setFooter({ text: 'Better luck next time!' });
            await this.safeReply(message, { embeds: [embed] });
        }
    }
    async handleGiveUser(message, args) {
        if (!message.guild)
            return;
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?give <@user> <amount>');
            return;
        }
        const targetUser = message.mentions.users.first();
        if (!targetUser || targetUser.bot) {
            await this.safeReply(message, '❌ Please mention a valid user (not a bot)!');
            return;
        }
        if (targetUser.id === message.author.id) {
            await this.safeReply(message, '❌ You cannot give currency to yourself!');
            return;
        }
        const parsedAmount = parseFloat(args[1]);
        const amount = Math.floor(parsedAmount);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(parsedAmount) || parsedAmount <= 0 || !Number.isInteger(parsedAmount) || amount < 1) {
            await this.safeReply(message, '❌ Please provide a valid positive whole number!');
            return;
        }
        if (amount > user.balance) {
            await this.safeReply(message, `❌ Insufficient funds! You only have **${user.balance.toLocaleString()}** 💰`);
            return;
        }
        this.dataManager.removeCurrency(message.guild.id, message.author.id, amount);
        this.dataManager.addCurrencyRaw(message.guild.id, targetUser.id, amount);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('💸 Currency Transferred!')
            .setDescription(`${message.author} gave **${amount.toLocaleString()}** 💰 to ${targetUser}!\n\n💰 **Your new balance:** ${(user.balance - amount).toLocaleString()}`)
            .setFooter({ text: 'Generous!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleStats(message, args) {
        if (!message.guild)
            return;
        const targetUser = args.length > 0 ? message.mentions.users.first() : message.author;
        if (!targetUser) {
            await this.safeReply(message, '❌ User not found!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, targetUser.id);
        const guildData = this.dataManager.getAllUsers(message.guild.id);
        const allUsers = Object.values(guildData);
        const rank = allUsers.sort((a, b) => b.balance - a.balance).findIndex(u => u.userId === targetUser.id) + 1;
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle(`📊 Stats for ${targetUser.username}`)
            .addFields({ name: '💰 Balance', value: `${user.balance.toLocaleString()} currency`, inline: true }, { name: '⚡ Boost', value: `${user.boost}x multiplier`, inline: true }, { name: '🏆 Rank', value: `#${rank} / ${allUsers.length}`, inline: true }, { name: '💬 Messages', value: `${user.messageCount.toLocaleString()}`, inline: true }, { name: '🎒 Items', value: `${user.inventory.length}`, inline: true }, { name: '🔥 Daily Streak', value: `${user.dailyStreak || 0} day(s)`, inline: true })
            .setFooter({ text: 'Keep earning to improve your stats!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleCooldowns(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        const cooldowns = [];
        if (user.lastDaily) {
            const timeLeft = 24 * 60 * 60 * 1000 - (now - user.lastDaily);
            if (timeLeft > 0) {
                const hours = Math.floor(timeLeft / (60 * 60 * 1000));
                const minutes = Math.floor((timeLeft % (60 * 60 * 1000)) / (60 * 1000));
                cooldowns.push(`🎁 **Daily:** ${hours}h ${minutes}m`);
            }
            else {
                cooldowns.push(`🎁 **Daily:** ✅ Ready!`);
            }
        }
        else {
            cooldowns.push(`🎁 **Daily:** ✅ Ready!`);
        }
        if (user.lastWork) {
            const timeLeft = 60 * 60 * 1000 - (now - user.lastWork);
            if (timeLeft > 0) {
                const minutes = Math.floor(timeLeft / (60 * 1000));
                cooldowns.push(`💼 **Work:** ${minutes}m`);
            }
            else {
                cooldowns.push(`💼 **Work:** ✅ Ready!`);
            }
        }
        else {
            cooldowns.push(`💼 **Work:** ✅ Ready!`);
        }
        if (user.lastWeekly) {
            const timeLeft = 7 * 24 * 60 * 60 * 1000 - (now - user.lastWeekly);
            if (timeLeft > 0) {
                const days = Math.floor(timeLeft / (24 * 60 * 60 * 1000));
                const hours = Math.floor((timeLeft % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
                cooldowns.push(`🎊 **Weekly:** ${days}d ${hours}h`);
            }
            else {
                cooldowns.push(`🎊 **Weekly:** ✅ Ready!`);
            }
        }
        else {
            cooldowns.push(`🎊 **Weekly:** ✅ Ready!`);
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xE67E22)
            .setTitle('⏰ Your Cooldowns')
            .setDescription(cooldowns.join('\n'))
            .setFooter({ text: 'Use these commands to earn currency!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleWeekly(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
        if (user.lastWeekly && now - user.lastWeekly < WEEK_MS) {
            const timeLeft = WEEK_MS - (now - user.lastWeekly);
            const days = Math.floor(timeLeft / (24 * 60 * 60 * 1000));
            const hours = Math.floor((timeLeft % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
            await this.safeReply(message, `⏰ Weekly reward already claimed!\n\nCome back in **${days}d ${hours}h**`);
            return;
        }
        const reward = 5000;
        user.lastWeekly = now;
        this.dataManager.addCurrency(message.guild.id, message.author.id, reward);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('🎊 Weekly Reward Claimed!')
            .setDescription(`✨ You earned **${reward.toLocaleString()}** 💰!\n\n💰 **New balance:** ${(user.balance + reward).toLocaleString()}`)
            .setFooter({ text: 'Come back in 7 days for another weekly reward!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleHourly(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        const HOUR_MS = 60 * 60 * 1000;
        if (user.lastHourly && now - user.lastHourly < HOUR_MS) {
            const timeLeft = HOUR_MS - (now - user.lastHourly);
            const minutes = Math.ceil(timeLeft / 60000);
            await this.safeReply(message, `⏰ Hourly reward already claimed!\n\nCome back in **${minutes}** minute(s)`);
            return;
        }
        const baseReward = 1000;
        const bonusMultiplier = user.boost || 1;
        const reward = Math.floor(baseReward * bonusMultiplier);
        user.lastHourly = now;
        this.dataManager.addCurrency(message.guild.id, message.author.id, reward);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x00BFFF)
            .setTitle('⏰ Hourly Reward Claimed!')
            .setDescription(`💰 **Base reward:** ${baseReward.toLocaleString()}\n` +
            `⚡ **Boost multiplier:** ${bonusMultiplier}x\n` +
            `✨ **Total earned:** ${reward.toLocaleString()} 💰!\n\n` +
            `💵 **New balance:** ${(user.balance + reward).toLocaleString()}`)
            .setFooter({ text: 'Come back in 1 hour for another reward!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleMine(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        if (!user.miningLevel)
            user.miningLevel = 1;
        if (!user.lastMine)
            user.lastMine = now;
        const timeSinceLastMine = now - user.lastMine;
        const MINE_INTERVAL = 30 * 60 * 1000;
        if (timeSinceLastMine < MINE_INTERVAL) {
            const timeLeft = MINE_INTERVAL - timeSinceLastMine;
            const minutes = Math.ceil(timeLeft / 60000);
            await this.safeReply(message, `⛏️ Your miners are still working!\n\nCheck back in **${minutes}** minute(s)`);
            return;
        }
        const passiveEarnings = Math.floor((timeSinceLastMine / 1000) * user.miningLevel * 10);
        const cappedEarnings = Math.min(passiveEarnings, user.miningLevel * 50000);
        user.lastMine = now;
        this.dataManager.addCurrency(message.guild.id, message.author.id, cappedEarnings);
        const upgradeCost = user.miningLevel * 10000;
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFAA00)
            .setTitle('⛏️ Mining Operation!')
            .setDescription(`💎 **Mining Level:** ${user.miningLevel}\n` +
            `💰 **Mined:** ${cappedEarnings.toLocaleString()} 💰!\n` +
            `📈 **Production:** ${(user.miningLevel * 10).toLocaleString()}/second\n\n` +
            `💵 **New balance:** ${(user.balance + cappedEarnings).toLocaleString()}\n\n` +
            `**Upgrade to Level ${user.miningLevel + 1}:** ${upgradeCost.toLocaleString()} 💰\n` +
            `Use \`?upgrade mine\` to boost production!`)
            .setFooter({ text: 'Passive income generates even while offline!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleStreak(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        if (!user.activityStreak)
            user.activityStreak = 1;
        if (!user.lastActivity)
            user.lastActivity = now;
        const timeSinceActivity = now - user.lastActivity;
        const ONE_DAY = 24 * 60 * 60 * 1000;
        if (timeSinceActivity < ONE_DAY) {
            const hoursLeft = Math.ceil((ONE_DAY - timeSinceActivity) / (60 * 60 * 1000));
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFF6B6B)
                .setTitle('🔥 Activity Streak')
                .setDescription(`**Current streak:** ${user.activityStreak} day(s)\n` +
                `**Multiplier:** ${user.activityStreak}x\n\n` +
                `Come back in **${hoursLeft}h** to claim tomorrow's streak bonus!`)
                .setFooter({ text: 'Higher streaks = bigger multipliers on all earnings!' });
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        if (timeSinceActivity > ONE_DAY * 2) {
            user.activityStreak = 1;
        }
        else {
            user.activityStreak++;
        }
        user.lastActivity = now;
        const streakReward = user.activityStreak * 2000;
        this.dataManager.addCurrency(message.guild.id, message.author.id, streakReward);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFF6B6B)
            .setTitle('🔥 Streak Claimed!')
            .setDescription(`**Day ${user.activityStreak} streak!**\n\n` +
            `💰 **Earned:** ${streakReward.toLocaleString()} 💰!\n` +
            `⚡ **Multiplier:** ${user.activityStreak}x\n\n` +
            `💵 **New balance:** ${(user.balance + streakReward).toLocaleString()}\n\n` +
            `Keep coming back daily to build your streak!`)
            .setFooter({ text: 'Miss 2 days and your streak resets!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleHeist(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        const HEIST_COOLDOWN = 6 * 60 * 60 * 1000;
        if (user.lastHeist && now - user.lastHeist < HEIST_COOLDOWN) {
            const timeLeft = HEIST_COOLDOWN - (now - user.lastHeist);
            const hours = Math.ceil(timeLeft / (60 * 60 * 1000));
            await this.safeReply(message, `🚨 You're laying low after your last heist!\n\nWait **${hours}** hour(s) before attempting another.`);
            return;
        }
        const minBet = 5000;
        if (user.balance < minBet) {
            await this.safeReply(message, `❌ You need at least **${minBet.toLocaleString()}** 💰 to attempt a heist!`);
            return;
        }
        user.lastHeist = now;
        const successChance = 0.60;
        const success = Math.random() < successChance;
        if (success) {
            const multiplier = 2 + Math.random() * 3;
            const wager = Math.floor(user.balance * 0.3);
            const winnings = Math.floor(wager * multiplier);
            this.dataManager.addCurrency(message.guild.id, message.author.id, winnings);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x00FF00)
                .setTitle('💰 HEIST SUCCESSFUL!')
                .setDescription(`🎉 **You pulled it off!**\n\n` +
                `💼 **Haul:** ${winnings.toLocaleString()} 💰!\n` +
                `📊 **Multiplier:** ${multiplier.toFixed(1)}x\n\n` +
                `💵 **New balance:** ${(user.balance + winnings).toLocaleString()}`)
                .setFooter({ text: 'High risk, high reward! Cooldown: 6 hours' });
            await this.safeReply(message, { embeds: [embed] });
        }
        else {
            const loss = Math.floor(user.balance * 0.2);
            this.dataManager.removeCurrency(message.guild.id, message.author.id, loss);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('🚨 HEIST FAILED!')
                .setDescription(`😬 **The cops caught you!**\n\n` +
                `💸 **Lost:** ${loss.toLocaleString()} 💰 in bail!\n\n` +
                `💵 **New balance:** ${(user.balance - loss).toLocaleString()}`)
                .setFooter({ text: 'Better luck next time! Cooldown: 6 hours' });
            await this.safeReply(message, { embeds: [embed] });
        }
    }
    async handleSpin(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const now = Date.now();
        const SPIN_COOLDOWN = 2 * 60 * 60 * 1000;
        if (user.lastSpin && now - user.lastSpin < SPIN_COOLDOWN) {
            const timeLeft = SPIN_COOLDOWN - (now - user.lastSpin);
            const minutes = Math.ceil(timeLeft / 60000);
            await this.safeReply(message, `🎰 The wheel is cooling down!\n\nCome back in **${minutes}** minute(s)`);
            return;
        }
        user.lastSpin = now;
        const prizes = [
            { emoji: '💎', name: 'JACKPOT', amount: 100000, chance: 0.01 },
            { emoji: '👑', name: 'MEGA WIN', amount: 50000, chance: 0.05 },
            { emoji: '💰', name: 'Big Win', amount: 20000, chance: 0.10 },
            { emoji: '🎉', name: 'Win', amount: 10000, chance: 0.20 },
            { emoji: '🎁', name: 'Small Win', amount: 5000, chance: 0.30 },
            { emoji: '😐', name: 'Nothing', amount: 0, chance: 0.34 }
        ];
        const roll = Math.random();
        let cumulativeChance = 0;
        let wonPrize = prizes[prizes.length - 1];
        for (const prize of prizes) {
            cumulativeChance += prize.chance;
            if (roll <= cumulativeChance) {
                wonPrize = prize;
                break;
            }
        }
        if (wonPrize.amount > 0) {
            this.dataManager.addCurrency(message.guild.id, message.author.id, wonPrize.amount);
        }
        const color = wonPrize.amount === 0 ? 0x808080 : wonPrize.amount >= 50000 ? 0xFFD700 : 0x00FF00;
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(color)
            .setTitle('🎰 Lucky Wheel!')
            .setDescription(`${wonPrize.emoji} **${wonPrize.name.toUpperCase()}!** ${wonPrize.emoji}\n\n` +
            (wonPrize.amount > 0
                ? `💰 **Won:** ${wonPrize.amount.toLocaleString()} 💰!\n\n💵 **New balance:** ${(user.balance + wonPrize.amount).toLocaleString()}`
                : '😐 **Better luck next time!**\n\n💵 **Balance:** ${user.balance.toLocaleString()}'))
            .setFooter({ text: 'Free spin every 2 hours!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handlePay(message, args) {
        if (!message.guild)
            return;
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?pay <@user> <amount>');
            return;
        }
        const targetUser = message.mentions.users.first();
        if (!targetUser || targetUser.bot) {
            await this.safeReply(message, '❌ Please mention a valid user (not a bot)!');
            return;
        }
        if (targetUser.id === message.author.id) {
            await this.safeReply(message, '❌ You cannot pay yourself!');
            return;
        }
        const parsedAmount = parseFloat(args[1]);
        const amount = Math.floor(parsedAmount);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(parsedAmount) || parsedAmount <= 0 || !Number.isInteger(parsedAmount) || amount < 1) {
            await this.safeReply(message, '❌ Please provide a valid positive whole number!');
            return;
        }
        if (amount > user.balance) {
            await this.safeReply(message, `❌ Insufficient funds! You only have **${user.balance.toLocaleString()}** 💰`);
            return;
        }
        // Same as give - confirmation via embed
        this.dataManager.removeCurrency(message.guild.id, message.author.id, amount);
        this.dataManager.addCurrencyRaw(message.guild.id, targetUser.id, amount);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle('💳 Payment Successful!')
            .setDescription(`✅ Paid **${amount.toLocaleString()}** 💰 to ${targetUser}\n\n💰 **Your new balance:** ${(user.balance - amount).toLocaleString()}`)
            .setFooter({ text: 'Transaction complete!' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleAddRole(message, args) {
        if (!message.guild)
            return;
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can add roles to the shop!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?role <@role or role name> <price>\n\nExample: ?role @VIP 10000\nExample: ?role Member 5000');
            return;
        }
        const price = parseInt(args[args.length - 1]);
        if (isNaN(price) || price <= 0) {
            await this.safeReply(message, '❌ Please provide a valid positive price!');
            return;
        }
        let role = message.mentions.roles.first();
        if (!role) {
            const roleName = args.slice(0, -1).join(' ');
            role = message.guild.roles.cache.find(r => r.name.toLowerCase() === roleName.toLowerCase());
        }
        if (!role) {
            await this.safeReply(message, '❌ Role not found! Please mention a role or use its exact name.');
            return;
        }
        if (role.id === message.guild.id) {
            await this.safeReply(message, '❌ Cannot add @everyone role to the shop!');
            return;
        }
        const existingRole = this.dataManager.getRoleShopItems(message.guild.id).find(r => r.roleId === role.id);
        if (existingRole) {
            await this.safeReply(message, `❌ **${role.name}** is already in the shop!`);
            return;
        }
        const roleItem = {
            id: `role_${role.id}`,
            guildId: message.guild.id,
            roleId: role.id,
            roleName: role.name,
            price: price
        };
        this.dataManager.addRoleShopItem(roleItem);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(role.color || 0x5865F2)
            .setTitle('✅ Role Added to Shop!')
            .setDescription(`**${role.name}** has been added to the shop!\n\n💵 **Price:** ${price.toLocaleString()} currency\n🎭 Users can now purchase this role with \`?buy ${role.name}\``)
            .setFooter({ text: 'One-time purchase only' });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleRemoveRole(message, args) {
        if (!message.guild)
            return;
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only the server owner or managers can remove roles from the shop!');
            return;
        }
        if (args.length < 1) {
            await this.safeReply(message, 'Usage: ?removerole <@role or role name>');
            return;
        }
        let role = message.mentions.roles.first();
        if (!role) {
            const roleName = args.join(' ');
            role = message.guild.roles.cache.find(r => r.name.toLowerCase() === roleName.toLowerCase());
        }
        if (!role) {
            await this.safeReply(message, '❌ Role not found! Please mention a role or use its exact name.');
            return;
        }
        const removed = this.dataManager.removeRoleShopItem(message.guild.id, role.id);
        if (removed) {
            await this.safeReply(message, `✅ **${role.name}** has been removed from the shop!`);
        }
        else {
            await this.safeReply(message, `❌ **${role.name}** is not in the shop!`);
        }
    }
    async handleTrivia(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const cooldown = 300000;
        const now = Date.now();
        if (user.lastTrivia && now - user.lastTrivia < cooldown) {
            const timeLeft = Math.ceil((cooldown - (now - user.lastTrivia)) / 60000);
            await this.safeReply(message, `⏰ You can play trivia again in **${timeLeft}** minute(s)!`);
            return;
        }
        const triviaQuestions = [
            { q: 'What is the capital of France?', a: ['paris'], reward: 500 },
            { q: 'What is 2 + 2?', a: ['4', 'four'], reward: 300 },
            { q: 'What color is the sky?', a: ['blue'], reward: 400 },
            { q: 'How many continents are there?', a: ['7', 'seven'], reward: 600 },
            { q: 'What is the largest ocean?', a: ['pacific'], reward: 700 },
            { q: 'Who painted the Mona Lisa?', a: ['leonardo da vinci', 'da vinci', 'leonardo'], reward: 800 },
            { q: 'What year did World War 2 end?', a: ['1945'], reward: 900 },
            { q: 'What is the fastest land animal?', a: ['cheetah'], reward: 650 },
            { q: 'How many planets are in our solar system?', a: ['8', 'eight'], reward: 550 },
            { q: 'What is H2O commonly known as?', a: ['water'], reward: 450 }
        ];
        const question = triviaQuestions[Math.floor(Math.random() * triviaQuestions.length)];
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFF6B9D)
            .setTitle('🎯 Trivia Showdown!')
            .setDescription(`**${question.q}**\n\n💰 Prize: **${question.reward.toLocaleString()}** currency\n⏱️ You have **20 seconds** to answer!`)
            .setFooter({ text: 'Type your answer in chat!' });
        await this.safeReply(message, { embeds: [embed] });
        const filter = (m) => m.author.id === message.author.id;
        const collector = message.channel.createMessageCollector({ filter, time: 20000, max: 1 });
        collector.on('collect', async (m) => {
            const answer = m.content.toLowerCase().trim();
            if (question.a.some(a => answer.includes(a))) {
                const streakBonus = (user.triviaStreak || 0) * 100;
                const totalReward = question.reward + streakBonus;
                this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, totalReward);
                user.lastTrivia = now;
                user.triviaStreak = (user.triviaStreak || 0) + 1;
                const winEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0x00FF00)
                    .setTitle('✅ Correct!')
                    .setDescription(`🎉 **${question.reward.toLocaleString()}** currency earned!\n${streakBonus > 0 ? `🔥 **Streak bonus:** +${streakBonus}\n` : ''}🏆 **Streak:** ${user.triviaStreak}\n💰 **New balance:** ${(user.balance + totalReward).toLocaleString()}`);
                await this.safeReply(m, { embeds: [winEmbed] });
            }
            else {
                user.lastTrivia = now;
                user.triviaStreak = 0;
                const loseEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0xFF0000)
                    .setTitle('❌ Wrong!')
                    .setDescription(`The correct answer was: **${question.a[0]}**\n💔 Streak reset!`);
                await this.safeReply(m, { embeds: [loseEmbed] });
            }
        });
        collector.on('end', async (collected) => {
            if (collected.size === 0) {
                user.lastTrivia = now;
                user.triviaStreak = 0;
                await this.safeReply(message, '⏰ Time\'s up! Better luck next time!');
            }
        });
    }
    async handleInvest(message, args) {
        if (!message.guild)
            return;
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?invest <amount> <duration>\nDuration: 1h, 6h, 12h, 24h\nExample: ?invest 10000 6h');
            return;
        }
        const amount = parseInt(args[0]);
        const duration = args[1].toLowerCase();
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(amount) || amount < 1000) {
            await this.safeReply(message, '❌ Minimum investment is **1,000** currency!');
            return;
        }
        if (amount > user.balance) {
            await this.safeReply(message, `❌ You only have **${user.balance.toLocaleString()}** 💰!`);
            return;
        }
        const durations = {
            '1h': { ms: 3600000, rate: 6.0 },
            '6h': { ms: 21600000, rate: 16.0 },
            '12h': { ms: 43200000, rate: 31.0 },
            '24h': { ms: 86400000, rate: 51.0 }
        };
        if (!durations[duration]) {
            await this.safeReply(message, '❌ Invalid duration! Use: 1h, 6h, 12h, or 24h');
            return;
        }
        this.dataManager.removeCurrency(message.guild.id, message.author.id, amount);
        const bond = {
            id: `bond_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            amount,
            startTime: Date.now(),
            duration: durations[duration].ms,
            returnRate: durations[duration].rate
        };
        if (!user.investmentBonds)
            user.investmentBonds = [];
        user.investmentBonds.push(bond);
        const returns = Math.floor(amount * durations[duration].rate);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle('📈 Investment Created!')
            .setDescription(`💰 **Invested:** ${amount.toLocaleString()}\n` +
            `⏱️ **Duration:** ${duration}\n` +
            `📊 **Return Rate:** ${((durations[duration].rate - 1) * 100).toFixed(0)}%\n` +
            `💵 **Returns:** ${returns.toLocaleString()}\n\n` +
            `Use \`?withdraw\` after ${duration} to claim your returns!`);
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleWithdraw(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.investmentBonds || user.investmentBonds.length === 0) {
            await this.safeReply(message, '❌ You have no active investments!');
            return;
        }
        const now = Date.now();
        const matured = user.investmentBonds.filter(b => now >= b.startTime + b.duration);
        if (matured.length === 0) {
            const nextMaturity = Math.min(...user.investmentBonds.map(b => b.startTime + b.duration));
            const timeLeft = Math.ceil((nextMaturity - now) / 60000);
            await this.safeReply(message, `⏰ Your earliest investment matures in **${timeLeft}** minute(s)!`);
            return;
        }
        const totalReturns = matured.reduce((sum, b) => sum + Math.floor(b.amount * b.returnRate), 0);
        user.investmentBonds = user.investmentBonds.filter(b => now < b.startTime + b.duration);
        this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, totalReturns);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x00FF00)
            .setTitle('💰 Investment Withdrawn!')
            .setDescription(`✅ Withdrew **${matured.length}** bond(s)\n💵 **Total returns:** ${totalReturns.toLocaleString()}\n💰 **New balance:** ${(user.balance + totalReturns).toLocaleString()}`);
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleAchievements(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const achievements = [
            { id: 'first_message', name: 'First Steps', desc: 'Send your first message', req: 1, reward: 500, emoji: '👣', check: user.messageCount >= 1 },
            { id: 'hundred_messages', name: 'Chatterbox', desc: 'Send 100 messages', req: 100, reward: 2000, emoji: '💬', check: user.messageCount >= 100, title: 'Chatterbox' },
            { id: 'thousand_messages', name: 'Social Butterfly', desc: 'Send 1000 messages', req: 1000, reward: 10000, emoji: '🦋', check: user.messageCount >= 1000, title: 'Social Butterfly' },
            { id: 'millionaire', name: 'Millionaire', desc: 'Earn 1,000,000 currency', req: 1000000, reward: 50000, emoji: '💰', check: user.balance >= 1000000, title: 'Millionaire' },
            { id: 'shopaholic', name: 'Shopaholic', desc: 'Buy 10 items', req: 10, reward: 5000, emoji: '🛍️', check: (user.purchasedItems?.length || 0) >= 10, title: 'Shopaholic' },
            { id: 'gambler', name: 'High Roller', desc: 'Win 10 coinflips', req: 10, reward: 8000, emoji: '🎲', check: false, title: 'High Roller' }
        ];
        if (!user.achievements)
            user.achievements = [];
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle('🏆 Achievements')
            .setDescription(`Your current title: **${user.title || 'None'}**\n\`?settitle <name>\` to equip a title!`);
        achievements.forEach(ach => {
            const unlocked = user.achievements.includes(ach.id) || ach.check;
            const status = unlocked ? '✅ UNLOCKED' : `🔒 ${Math.floor((user.messageCount / ach.req) * 100)}%`;
            embed.addFields({
                name: `${ach.emoji} ${ach.name}`,
                value: `${ach.desc}\n${status}${ach.title ? ` • Title: ${ach.title}` : ''}`,
                inline: true
            });
            if (ach.check && !user.achievements.includes(ach.id)) {
                user.achievements.push(ach.id);
                this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, ach.reward);
                this.safeReply(message, `🎉 **Achievement Unlocked:** ${ach.emoji} ${ach.name}! +${ach.reward.toLocaleString()} 💰`);
            }
        });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleSetTitle(message, args) {
        if (!message.guild)
            return;
        if (args.length === 0) {
            await this.safeReply(message, 'Usage: ?settitle <title name>\nExample: ?settitle Chatterbox');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const titleName = args.join(' ');
        const validTitles = ['Chatterbox', 'Social Butterfly', 'Millionaire', 'Shopaholic', 'High Roller'];
        if (!validTitles.includes(titleName)) {
            await this.safeReply(message, `❌ Invalid title! Available titles:\n${validTitles.map(t => `• ${t}`).join('\n')}`);
            return;
        }
        user.title = titleName;
        await this.safeReply(message, `✅ Title set to **${titleName}**!`);
    }
    async handleDuel(message, args) {
        if (!message.guild)
            return;
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?duel <@user> <wager>\nExample: ?duel @friend 1000');
            return;
        }
        const target = message.mentions.users.first();
        if (!target || target.bot || target.id === message.author.id) {
            await this.safeReply(message, '❌ Please mention a valid user (not yourself or a bot)!');
            return;
        }
        const wager = parseInt(args[1]);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(wager) || wager < 100) {
            await this.safeReply(message, '❌ Minimum wager is **100** currency!');
            return;
        }
        if (wager > user.balance) {
            await this.safeReply(message, `❌ You only have **${user.balance.toLocaleString()}** 💰!`);
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFF6B9D)
            .setTitle('⚔️ Duel Challenge!')
            .setDescription(`${target}, ${message.author} has challenged you to a duel!\n\n💰 **Wager:** ${wager.toLocaleString()}\n\nType \`?accept ${message.author.username}\` to accept!`)
            .setFooter({ text: 'Challenge expires in 60 seconds' });
        await this.safeReply(message, { embeds: [embed] });
        const challenge = {
            id: `${message.author.id}_${target.id}_${Date.now()}`,
            guildId: message.guild.id,
            challengerId: message.author.id,
            targetId: target.id,
            wager,
            expiresAt: Date.now() + 60000
        };
        const challenges = this.dataManager.getDuelChallenges();
        challenges.push(challenge);
        this.dataManager.setDuelChallenges(challenges);
    }
    async handleAcceptDuel(message, args) {
        if (!message.guild)
            return;
        const challenges = this.dataManager.getDuelChallenges();
        if (challenges.length === 0) {
            await this.safeReply(message, '❌ No pending duel challenges!');
            return;
        }
        const challenge = challenges.find(c => c.targetId === message.author.id && c.guildId === message.guild.id && Date.now() < c.expiresAt);
        if (!challenge) {
            await this.safeReply(message, '❌ No pending duel challenges for you!');
            return;
        }
        const target = this.dataManager.getUser(message.guild.id, message.author.id);
        const challenger = this.dataManager.getUser(message.guild.id, challenge.challengerId);
        if (target.balance < challenge.wager) {
            await this.safeReply(message, `❌ You need **${challenge.wager.toLocaleString()}** 💰 to accept this duel!`);
            return;
        }
        const winner = Math.random() < 0.5 ? message.author.id : challenge.challengerId;
        const loser = winner === message.author.id ? challenge.challengerId : message.author.id;
        this.dataManager.removeCurrency(message.guild.id, message.author.id, challenge.wager);
        this.dataManager.removeCurrency(message.guild.id, challenge.challengerId, challenge.wager);
        this.dataManager.addCurrencyRaw(message.guild.id, winner, challenge.wager * 2);
        if (winner === message.author.id) {
            if (!target.duelsWon)
                target.duelsWon = 0;
            target.duelsWon++;
            if (!challenger.duelsLost)
                challenger.duelsLost = 0;
            challenger.duelsLost++;
        }
        else {
            if (!challenger.duelsWon)
                challenger.duelsWon = 0;
            challenger.duelsWon++;
            if (!target.duelsLost)
                target.duelsLost = 0;
            target.duelsLost++;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(winner === message.author.id ? 0x00FF00 : 0xFF0000)
            .setTitle('⚔️ Duel Complete!')
            .setDescription(`🏆 **Winner:** <@${winner}>\n💰 **Prize:** ${(challenge.wager * 2).toLocaleString()}`);
        await this.safeReply(message, { embeds: [embed] });
        this.dataManager.setDuelChallenges(challenges.filter(c => c.id !== challenge.id));
    }
    async handleFaceoff(message, args) {
        if (!message.guild)
            return;
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?faceoff <@user> <wager>\nExample: ?faceoff @friend 1000');
            return;
        }
        const target = message.mentions.users.first();
        if (!target || target.bot || target.id === message.author.id) {
            await this.safeReply(message, '❌ Please mention a valid user (not yourself or a bot)!');
            return;
        }
        const wager = parseInt(args[1]);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(wager) || wager < 100) {
            await this.safeReply(message, '❌ Minimum wager is **100** currency!');
            return;
        }
        if (wager > user.balance) {
            await this.safeReply(message, `❌ You only have **${user.balance.toLocaleString()}** 💰!`);
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFF6B35)
            .setTitle('🔫 Face-Off Challenge!')
            .setDescription(`${target}, ${message.author} has challenged you to a quick draw duel!\n\n💰 **Wager:** ${wager.toLocaleString()}\n\n⚡ **How it works:**\n• Wait for the target emoji to appear (3-20s)\n• First to react wins!\n• 💣 **BOMB WARNING:** If you see 💣, DON'T react or you lose!\n\nType \`?acceptfaceoff\` to accept!`)
            .setFooter({ text: 'Challenge expires in 60 seconds' });
        await this.safeReply(message, { embeds: [embed] });
        const challenge = {
            id: `${message.author.id}_${target.id}_${Date.now()}`,
            guildId: message.guild.id,
            challengerId: message.author.id,
            targetId: target.id,
            wager,
            expiresAt: Date.now() + 60000
        };
        const challenges = this.dataManager.getFaceoffChallenges();
        challenges.push(challenge);
        this.dataManager.setFaceoffChallenges(challenges);
    }
    async handleAcceptFaceoff(message, args) {
        if (!message.guild)
            return;
        const challenges = this.dataManager.getFaceoffChallenges();
        if (challenges.length === 0) {
            await this.safeReply(message, '❌ No pending face-off challenges!');
            return;
        }
        const challenge = challenges.find(c => c.targetId === message.author.id && c.guildId === message.guild.id && Date.now() < c.expiresAt);
        if (!challenge) {
            await this.safeReply(message, '❌ No pending face-off challenges for you!');
            return;
        }
        const target = this.dataManager.getUser(message.guild.id, message.author.id);
        const challenger = this.dataManager.getUser(message.guild.id, challenge.challengerId);
        if (target.balance < challenge.wager) {
            await this.safeReply(message, `❌ You need **${challenge.wager.toLocaleString()}** 💰 to accept this face-off!`);
            return;
        }
        this.dataManager.removeCurrency(message.guild.id, message.author.id, challenge.wager);
        this.dataManager.removeCurrency(message.guild.id, challenge.challengerId, challenge.wager);
        const isBomb = Math.random() < 0.25;
        const delay = Math.floor(Math.random() * 17000) + 3000;
        const startEmbed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFAA00)
            .setTitle('🔫 Face-Off Started!')
            .setDescription(`⏳ Get ready... wait for the signal!\n\n👥 **Players:**\n<@${challenge.challengerId}> vs <@${challenge.targetId}>\n💰 **Prize:** ${(challenge.wager * 2).toLocaleString()}`)
            .setFooter({ text: 'First to react wins!' });
        const sentMessage = await this.safeReply(message, { embeds: [startEmbed] });
        setTimeout(async () => {
            const targetEmoji = isBomb ? '💣' : '🎯';
            try {
                await sentMessage.react(targetEmoji);
            }
            catch (error) {
                console.error('Failed to add reaction:', error);
                return;
            }
            const filter = (reaction, user) => {
                return [challenge.challengerId, challenge.targetId].includes(user.id) && reaction.emoji.name === targetEmoji;
            };
            const collector = sentMessage.createReactionCollector({ filter, time: 2000, max: 1 });
            collector.on('collect', async (reaction, user) => {
                let winner;
                let loser;
                if (isBomb) {
                    winner = user.id === challenge.challengerId ? challenge.targetId : challenge.challengerId;
                    loser = user.id;
                }
                else {
                    winner = user.id;
                    loser = user.id === challenge.challengerId ? challenge.targetId : challenge.challengerId;
                }
                this.dataManager.addCurrencyRaw(message.guild.id, winner, challenge.wager * 2);
                const resultEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0x00FF00)
                    .setTitle(isBomb ? '💣 Bomb Trap!' : '🎯 Quick Draw!')
                    .setDescription(`${isBomb ? '💥 ' + `<@${loser}>` + ' hit the bomb!' : '⚡ ' + `<@${winner}>` + ' was faster!'}\n\n🏆 **Winner:** <@${winner}>\n💰 **Prize:** ${(challenge.wager * 2).toLocaleString()}`);
                await sentMessage.reply({ embeds: [resultEmbed] });
            });
            collector.on('end', async (collected) => {
                if (collected.size === 0) {
                    this.dataManager.addCurrencyRaw(message.guild.id, challenge.challengerId, challenge.wager);
                    this.dataManager.addCurrencyRaw(message.guild.id, challenge.targetId, challenge.wager);
                    const timeoutEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0xFF0000)
                        .setTitle('⏰ Time\'s Up!')
                        .setDescription('Nobody reacted in time! Wagers returned.');
                    await sentMessage.reply({ embeds: [timeoutEmbed] });
                }
            });
        }, delay);
        this.dataManager.setFaceoffChallenges(challenges.filter(c => c.id !== challenge.id));
    }
    async handleRps(message, args) {
        if (!message.guild)
            return;
        if (args.length < 2) {
            await this.safeReply(message, 'Usage: ?rps <@user> <wager>\nExample: ?rps @friend 1000');
            return;
        }
        const target = message.mentions.users.first();
        if (!target || target.bot || target.id === message.author.id) {
            await this.safeReply(message, '❌ Please mention a valid user (not yourself or a bot)!');
            return;
        }
        const wager = parseInt(args[1]);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(wager) || wager < 100) {
            await this.safeReply(message, '❌ Minimum wager is **100** currency!');
            return;
        }
        if (wager > user.balance) {
            await this.safeReply(message, `❌ You only have **${user.balance.toLocaleString()}** 💰!`);
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('✊✋✌️ Rock Paper Scissors!')
            .setDescription(`${target}, ${message.author} has challenged you to Rock Paper Scissors!\n\n💰 **Wager:** ${wager.toLocaleString()}\n\nType \`?acceptrps\` to accept!`)
            .setFooter({ text: 'Challenge expires in 60 seconds' });
        await this.safeReply(message, { embeds: [embed] });
        const challenge = {
            id: `${message.author.id}_${target.id}_${Date.now()}`,
            guildId: message.guild.id,
            challengerId: message.author.id,
            targetId: target.id,
            wager,
            expiresAt: Date.now() + 60000
        };
        const challenges = this.dataManager.getRpsChallenges();
        challenges.push(challenge);
        this.dataManager.setRpsChallenges(challenges);
    }
    async handleAcceptRps(message, args) {
        if (!message.guild)
            return;
        const challenges = this.dataManager.getRpsChallenges();
        if (challenges.length === 0) {
            await this.safeReply(message, '❌ No pending RPS challenges!');
            return;
        }
        const challenge = challenges.find(c => c.targetId === message.author.id && c.guildId === message.guild.id && Date.now() < c.expiresAt);
        if (!challenge) {
            await this.safeReply(message, '❌ No pending RPS challenges for you!');
            return;
        }
        const target = this.dataManager.getUser(message.guild.id, message.author.id);
        const challenger = this.dataManager.getUser(message.guild.id, challenge.challengerId);
        if (target.balance < challenge.wager) {
            await this.safeReply(message, `❌ You need **${challenge.wager.toLocaleString()}** 💰 to accept this challenge!`);
            return;
        }
        this.dataManager.removeCurrency(message.guild.id, message.author.id, challenge.wager);
        this.dataManager.removeCurrency(message.guild.id, challenge.challengerId, challenge.wager);
        const row = new discord_js_1.ActionRowBuilder()
            .addComponents(new discord_js_1.ButtonBuilder()
            .setCustomId('rps_rock')
            .setLabel('Rock')
            .setEmoji('🪨')
            .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
            .setCustomId('rps_paper')
            .setLabel('Paper')
            .setEmoji('📄')
            .setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder()
            .setCustomId('rps_scissors')
            .setLabel('Scissors')
            .setEmoji('✂️')
            .setStyle(discord_js_1.ButtonStyle.Danger));
        const startEmbed = new discord_js_1.EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('✊✋✌️ Rock Paper Scissors!')
            .setDescription(`**Players:**\n<@${challenge.challengerId}> vs <@${challenge.targetId}>\n\n💰 **Prize:** ${(challenge.wager * 2).toLocaleString()}\n\n⏱️ **30 seconds** to make your choice!\n🔘 Click a button below to choose!\n🔒 Your choice will be hidden until both players choose!`)
            .setFooter({ text: 'Only the two players can click the buttons!' });
        const sentMessage = await this.safeReply(message, { embeds: [startEmbed], components: [row] });
        let challengerChoice = null;
        let targetChoice = null;
        const filter = (interaction) => {
            return [challenge.challengerId, challenge.targetId].includes(interaction.user.id) &&
                interaction.customId.startsWith('rps_');
        };
        const collector = sentMessage.createMessageComponentCollector({
            filter,
            time: 30000
        });
        collector.on('collect', async (interaction) => {
            const choice = interaction.customId.replace('rps_', '');
            if (interaction.user.id === challenge.challengerId) {
                if (challengerChoice) {
                    await interaction.reply({ content: '❌ You already made your choice!', ephemeral: true });
                    return;
                }
                challengerChoice = choice;
                await interaction.reply({ content: `✅ You chose **${choice}**! Waiting for opponent...`, ephemeral: true });
            }
            else if (interaction.user.id === challenge.targetId) {
                if (targetChoice) {
                    await interaction.reply({ content: '❌ You already made your choice!', ephemeral: true });
                    return;
                }
                targetChoice = choice;
                await interaction.reply({ content: `✅ You chose **${choice}**! Waiting for opponent...`, ephemeral: true });
            }
            if (challengerChoice && targetChoice) {
                collector.stop('both_chosen');
            }
        });
        collector.on('end', async (collected, reason) => {
            await sentMessage.edit({ components: [] });
            if (reason === 'both_chosen' && challengerChoice && targetChoice) {
                const waitEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0xFFAA00)
                    .setTitle('⏳ Revealing Results...')
                    .setDescription('Both players have chosen! Results in **5 seconds**...');
                await sentMessage.edit({ embeds: [waitEmbed] });
                await new Promise(resolve => setTimeout(resolve, 5000));
                const emojis = {
                    rock: '🪨',
                    paper: '📄',
                    scissors: '✂️'
                };
                let result;
                if (challengerChoice === targetChoice) {
                    result = 'tie';
                }
                else if ((challengerChoice === 'rock' && targetChoice === 'scissors') ||
                    (challengerChoice === 'paper' && targetChoice === 'rock') ||
                    (challengerChoice === 'scissors' && targetChoice === 'paper')) {
                    result = 'challenger';
                }
                else {
                    result = 'target';
                }
                let resultEmbed;
                if (result === 'tie') {
                    this.dataManager.addCurrencyRaw(message.guild.id, challenge.challengerId, challenge.wager);
                    this.dataManager.addCurrencyRaw(message.guild.id, challenge.targetId, challenge.wager);
                    resultEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0xFFAA00)
                        .setTitle('🤝 It\'s a Tie!')
                        .setDescription(`<@${challenge.challengerId}>: ${emojis[challengerChoice]} **${challengerChoice}**\n<@${challenge.targetId}>: ${emojis[targetChoice]} **${targetChoice}**\n\n💰 Wagers returned!`);
                }
                else {
                    const winner = result === 'challenger' ? challenge.challengerId : challenge.targetId;
                    this.dataManager.addCurrencyRaw(message.guild.id, winner, challenge.wager * 2);
                    resultEmbed = new discord_js_1.EmbedBuilder()
                        .setColor(0x00FF00)
                        .setTitle('🏆 Winner!')
                        .setDescription(`<@${challenge.challengerId}>: ${emojis[challengerChoice]} **${challengerChoice}**\n<@${challenge.targetId}>: ${emojis[targetChoice]} **${targetChoice}**\n\n🎉 **Winner:** <@${winner}>\n💰 **Prize:** ${(challenge.wager * 2).toLocaleString()}`);
                }
                await sentMessage.edit({ embeds: [resultEmbed] });
            }
            else {
                this.dataManager.addCurrencyRaw(message.guild.id, challenge.challengerId, challenge.wager);
                this.dataManager.addCurrencyRaw(message.guild.id, challenge.targetId, challenge.wager);
                const timeoutEmbed = new discord_js_1.EmbedBuilder()
                    .setColor(0xFF0000)
                    .setTitle('⏰ Time\'s Up!')
                    .setDescription('Not all players made their choice in time! Wagers returned.');
                await sentMessage.edit({ embeds: [timeoutEmbed] });
            }
            this.dataManager.setRpsChallenges(challenges.filter(c => c.id !== challenge.id));
        });
    }
    async handleTreasureHunt(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const cost = 2000;
        if (user.balance < cost) {
            await this.safeReply(message, `❌ Treasure maps cost **${cost.toLocaleString()}** 💰!`);
            return;
        }
        this.dataManager.removeCurrency(message.guild.id, message.author.id, cost);
        const riddles = [
            { q: 'I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?', a: ['map'], prize: 5000 },
            { q: 'What has keys but no locks, space but no room, and you can enter but can\'t go inside?', a: ['keyboard'], prize: 6000 },
            { q: 'The more you take, the more you leave behind. What am I?', a: ['footsteps', 'steps'], prize: 7000 },
            { q: 'What can travel around the world while staying in a corner?', a: ['stamp'], prize: 5500 }
        ];
        const riddle = riddles[Math.floor(Math.random() * riddles.length)];
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle('🗺️ Treasure Hunt!')
            .setDescription(`**Riddle:**\n${riddle.q}\n\n💰 Treasure value: **${riddle.prize.toLocaleString()}**\n⏱️ 30 seconds to solve!`)
            .setFooter({ text: 'Type your answer!' });
        await this.safeReply(message, { embeds: [embed] });
        const filter = (m) => m.author.id === message.author.id;
        const collector = message.channel.createMessageCollector({ filter, time: 30000, max: 1 });
        collector.on('collect', async (m) => {
            if (riddle.a.some(a => m.content.toLowerCase().includes(a))) {
                this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, riddle.prize);
                if (!user.treasureHuntsCompleted)
                    user.treasureHuntsCompleted = 0;
                user.treasureHuntsCompleted++;
                await this.safeReply(m, `✅ **Treasure found!** +${riddle.prize.toLocaleString()} 💰`);
            }
            else {
                await this.safeReply(m, `❌ Wrong! The answer was: **${riddle.a[0]}**`);
            }
        });
        collector.on('end', async (collected) => {
            if (collected.size === 0) {
                await this.safeReply(message, '⏰ Time\'s up! The treasure was lost!');
            }
        });
    }
    async handleTrade(message, args) {
        if (!message.guild)
            return;
        if (args.length < 3) {
            await this.safeReply(message, 'Usage: ?trade <@user> <your currency> <their currency>\nExample: ?trade @friend 5000 3000');
            return;
        }
        const target = message.mentions.users.first();
        if (!target || target.bot || target.id === message.author.id) {
            await this.safeReply(message, '❌ Please mention a valid user!');
            return;
        }
        const senderAmount = parseInt(args[1]);
        const receiverAmount = parseInt(args[2]);
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (isNaN(senderAmount) || isNaN(receiverAmount) || senderAmount < 0 || receiverAmount < 0) {
            await this.safeReply(message, '❌ Invalid amounts!');
            return;
        }
        if (senderAmount > user.balance) {
            await this.safeReply(message, `❌ You only have **${user.balance.toLocaleString()}** 💰!`);
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x00D9FF)
            .setTitle('🤝 Trade Offer!')
            .setDescription(`${target}, ${message.author} wants to trade!\n\n` +
            `💰 **They offer:** ${senderAmount.toLocaleString()}\n` +
            `💵 **They want:** ${receiverAmount.toLocaleString()}\n\n` +
            `Type \`?accepttrade ${message.author.username}\` to accept!`)
            .setFooter({ text: 'Offer expires in 60 seconds' });
        await this.safeReply(message, { embeds: [embed] });
        const trade = {
            id: `${message.author.id}_${target.id}_${Date.now()}`,
            guildId: message.guild.id,
            senderId: message.author.id,
            receiverId: target.id,
            senderOffer: { currency: senderAmount, items: [] },
            receiverOffer: { currency: receiverAmount, items: [] },
            expiresAt: Date.now() + 60000,
            status: 'pending'
        };
        const offers = this.dataManager.getTradeOffers();
        offers.push(trade);
        this.dataManager.setTradeOffers(offers);
    }
    async handleAcceptTrade(message, args) {
        if (!message.guild)
            return;
        const offers = this.dataManager.getTradeOffers();
        if (offers.length === 0) {
            await this.safeReply(message, '❌ No pending trade offers!');
            return;
        }
        const trade = offers.find(t => t.receiverId === message.author.id && t.guildId === message.guild.id && Date.now() < t.expiresAt && t.status === 'pending');
        if (!trade) {
            await this.safeReply(message, '❌ No pending trades for you!');
            return;
        }
        const receiver = this.dataManager.getUser(message.guild.id, message.author.id);
        const sender = this.dataManager.getUser(message.guild.id, trade.senderId);
        if (receiver.balance < trade.receiverOffer.currency) {
            await this.safeReply(message, `❌ You need **${trade.receiverOffer.currency.toLocaleString()}** 💰!`);
            return;
        }
        if (sender.balance < trade.senderOffer.currency) {
            await this.safeReply(message, '❌ The sender no longer has enough currency!');
            return;
        }
        this.dataManager.removeCurrency(message.guild.id, trade.senderId, trade.senderOffer.currency);
        this.dataManager.removeCurrency(message.guild.id, trade.receiverId, trade.receiverOffer.currency);
        this.dataManager.addCurrencyRaw(message.guild.id, trade.senderId, trade.receiverOffer.currency);
        this.dataManager.addCurrencyRaw(message.guild.id, trade.receiverId, trade.senderOffer.currency);
        const tax = Math.floor((trade.senderOffer.currency + trade.receiverOffer.currency) * 0.05);
        await this.safeReply(message, `✅ **Trade complete!**\n💰 5% tax applied: ${tax.toLocaleString()}`);
        this.dataManager.setTradeOffers(offers.filter(t => t.id !== trade.id));
    }
    async handleQuests(message) {
        if (!message.guild)
            return;
        let guildQuests = this.dataManager.getDailyQuests(message.guild.id);
        const now = Date.now();
        if (!guildQuests || now - guildQuests.lastRefresh > 86400000) {
            const newQuests = [
                { id: 'q1', type: 'send_messages', requirement: 50, reward: 2000, description: 'Send 50 messages' },
                { id: 'q2', type: 'earn_currency', requirement: 10000, reward: 3000, description: 'Earn 10,000 currency' },
                { id: 'q3', type: 'use_commands', requirement: 10, reward: 1500, description: 'Use 10 commands' }
            ];
            guildQuests = {
                guildId: message.guild.id,
                quests: newQuests,
                lastRefresh: now
            };
            this.dataManager.setDailyQuests(message.guild.id, guildQuests);
        }
        const quests = guildQuests.quests;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0x00D9FF)
            .setTitle('📋 Daily Quests')
            .setDescription('Complete quests to earn bonus rewards!');
        quests.forEach((q) => {
            let progress = 0;
            if (q.type === 'send_messages')
                progress = user.messageCount;
            if (q.type === 'earn_currency')
                progress = user.balance;
            const percent = Math.min(100, Math.floor((progress / q.requirement) * 100));
            const status = percent >= 100 ? '✅ COMPLETE' : `${percent}%`;
            embed.addFields({
                name: q.description,
                value: `💰 Reward: ${q.reward.toLocaleString()}\n${status}`,
                inline: true
            });
        });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleBattlePass(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.battlePassXP)
            user.battlePassXP = 0;
        if (!user.battlePassLevel)
            user.battlePassLevel = 0;
        const xpNeeded = (user.battlePassLevel + 1) * 1000;
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFF6B9D)
            .setTitle('🎟️ Battle Pass')
            .setDescription(`**Level:** ${user.battlePassLevel}\n` +
            `**XP:** ${user.battlePassXP}/${xpNeeded}\n\n` +
            `🎁 **Earn XP by:**\n` +
            `• Sending messages (+10 XP)\n` +
            `• Completing quests (+50 XP)\n` +
            `• Using commands (+5 XP)`)
            .addFields({ name: 'Level 5', value: '🎁 1,000 currency', inline: true }, { name: 'Level 10', value: '⚡ 1.5x Boost', inline: true }, { name: 'Level 20', value: '💎 VIP Access', inline: true });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleScratchCard(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        const cost = 500;
        if (user.balance < cost) {
            await this.safeReply(message, `❌ Scratch cards cost **${cost.toLocaleString()}** 💰!`);
            return;
        }
        this.dataManager.removeCurrency(message.guild.id, message.author.id, cost);
        const prizes = [
            { prize: 0, chance: 0.50, emoji: '❌' },
            { prize: 500, chance: 0.25, emoji: '💵' },
            { prize: 1000, chance: 0.15, emoji: '💰' },
            { prize: 5000, chance: 0.08, emoji: '💎' },
            { prize: 10000, chance: 0.02, emoji: '👑' }
        ];
        const roll = Math.random();
        let cumulative = 0;
        let result = prizes[0];
        for (const p of prizes) {
            cumulative += p.chance;
            if (roll < cumulative) {
                result = p;
                break;
            }
        }
        if (result.prize > 0) {
            this.dataManager.addCurrencyRaw(message.guild.id, message.author.id, result.prize);
            if (!user.scratchCardsWon)
                user.scratchCardsWon = 0;
            user.scratchCardsWon++;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(result.prize > 0 ? 0x00FF00 : 0xFF0000)
            .setTitle('🎰 Scratch Card!')
            .setDescription(result.prize > 0
            ? `${result.emoji} **YOU WON ${result.prize.toLocaleString()}** 💰!`
            : `${result.emoji} Better luck next time!`)
            .setFooter({ text: `Cost: ${cost} • Balance: ${(user.balance + result.prize).toLocaleString()}` });
        await this.safeReply(message, { embeds: [embed] });
    }
    async handleVIP(message, args) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (args.length === 0) {
            const isVIP = user.vipTier && user.vipExpiry && user.vipExpiry > Date.now();
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFFD700)
                .setTitle('💎 VIP Membership')
                .setDescription(isVIP
                ? `✅ **Status:** VIP Active\n⏱️ **Expires:** <t:${Math.floor(user.vipExpiry / 1000)}:R>\n\n**Benefits:**\n• 2x Daily Rewards\n• Access to VIP-only items\n• Exclusive title\n• Priority support`
                : `**Purchase VIP:**\n\`?vip buy 7d\` - 7 days for 50,000\n\`?vip buy 30d\` - 30 days for 150,000`);
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        if (args[0] === 'buy') {
            const duration = args[1];
            const costs = {
                '7d': { ms: 604800000, cost: 50000 },
                '30d': { ms: 2592000000, cost: 150000 }
            };
            if (!costs[duration]) {
                await this.safeReply(message, '❌ Invalid duration! Use: 7d or 30d');
                return;
            }
            if (user.balance < costs[duration].cost) {
                await this.safeReply(message, `❌ VIP ${duration} costs **${costs[duration].cost.toLocaleString()}** 💰!`);
                return;
            }
            this.dataManager.removeCurrency(message.guild.id, message.author.id, costs[duration].cost);
            user.vipTier = 1;
            user.vipExpiry = Date.now() + costs[duration].ms;
            await this.safeReply(message, `✅ **VIP Activated!**\n⏱️ Expires in ${duration}!`);
        }
    }
    async handleCurrencySystem(message, args) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can toggle the currency system!');
            return;
        }
        if (args.length === 0 || (args[0] !== 'on' && args[0] !== 'off')) {
            await this.safeReply(message, 'Usage: ?currencysystem <on|off>');
            return;
        }
        const enabled = args[0] === 'on';
        this.dataManager.setCurrencySystemEnabled(message.guild.id, enabled);
        await this.safeReply(message, `✅ Currency system ${enabled ? 'ENABLED' : 'DISABLED'}! ${enabled ? 'Users will earn currency from messages.' : 'Users will no longer earn currency from messages.'}`);
    }
    async handleDismegleToggle(message, args) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can toggle Dismegle features!');
            return;
        }
        if (args.length === 0 || (args[0] !== 'on' && args[0] !== 'off')) {
            await this.safeReply(message, 'Usage: ?dismegle <on|off>');
            return;
        }
        const enabled = args[0] === 'on';
        this.dataManager.setDismegleEnabled(message.guild.id, enabled);
        await this.safeReply(message, `✅ Dismegle features ${enabled ? 'ENABLED' : 'DISABLED'}! ${enabled ? 'Users can now use random chat matching!' : 'Random chat features are disabled.'}`);
    }
    async handleTokenConfig(message, args) {
        if (!message.guild)
            return;
        if (message.guild.ownerId !== message.author.id) {
            await this.safeReply(message, '❌ Only the server owner can configure token shop!');
            return;
        }
        const config = this.dataManager.getRotatingShopConfig(message.guild.id);
        if (args.length === 0) {
            const muteTimeText = config.muteTokenDuration >= 60000
                ? `${Math.floor(config.muteTokenDuration / 60000)} minute${Math.floor(config.muteTokenDuration / 60000) !== 1 ? 's' : ''}`
                : `${Math.floor(config.muteTokenDuration / 1000)} second${Math.floor(config.muteTokenDuration / 1000) !== 1 ? 's' : ''}`;
            const nicknameTimeText = config.nicknameTokenDuration >= 60000
                ? `${Math.floor(config.nicknameTokenDuration / 60000)} minute${Math.floor(config.nicknameTokenDuration / 60000) !== 1 ? 's' : ''}`
                : `${Math.floor(config.nicknameTokenDuration / 1000)} second${Math.floor(config.nicknameTokenDuration / 1000) !== 1 ? 's' : ''}`;
            const timeUntilRestock = config.lastRestock > 0
                ? (config.lastRestock + 3600000) - Date.now()
                : 0;
            const minutesLeft = Math.floor(timeUntilRestock / 60000);
            const secondsLeft = Math.floor((timeUntilRestock % 60000) / 1000);
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('🎫 Rotating Token Shop Configuration')
                .setDescription(`**Status:** ${config.enabled ? '✅ ENABLED' : '❌ DISABLED'}\n` +
                `**Stock:** 2 tokens per hour\n` +
                (config.lastRestock > 0 ? `**Next Restock:** \`${minutesLeft}m ${secondsLeft}s\`\n` : '') +
                `**Current Tokens:** ${config.currentTokens.length > 0 ? config.currentTokens.map(t => t.replace('token_', '')).join(', ') : 'None (not restocked yet)'}`)
                .addFields({
                name: '🔇 Mute Token',
                value: `💰 Price: **${config.muteTokenPrice.toLocaleString()}**\n⏱️ Duration: **${muteTimeText}**\n🎲 22% chance for 10s`,
                inline: true
            }, {
                name: '📝 Nickname Token',
                value: `💰 Price: **${config.nicknameTokenPrice.toLocaleString()}**\n⏱️ Duration: **${nicknameTimeText}**`,
                inline: true
            })
                .setFooter({ text: 'Use ?tokenconfig <on/off> to toggle | ?tokenconfig <mute/nickname> <price/duration> <value>' });
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        if (args[0] === 'on' || args[0] === 'off') {
            const enabled = args[0] === 'on';
            this.dataManager.setRotatingShopConfig(message.guild.id, { enabled });
            await this.safeReply(message, `✅ Token shop ${enabled ? 'ENABLED' : 'DISABLED'}! ${enabled ? 'Tokens are now available in the shop!' : 'Tokens have been removed from the shop.'}`);
            return;
        }
        if (args.length < 3 || (args[0] !== 'mute' && args[0] !== 'nickname') || (args[1] !== 'price' && args[1] !== 'duration')) {
            await this.safeReply(message, '❌ Usage: `?tokenconfig <mute/nickname> <price/duration> <value>`\nExample: `?tokenconfig mute price 20000` or `?tokenconfig mute duration 5s` or `?tokenconfig nickname duration 1m`');
            return;
        }
        const tokenType = args[0];
        const setting = args[1];
        if (setting === 'price') {
            const value = parseInt(args[2]);
            if (isNaN(value) || value <= 0) {
                await this.safeReply(message, '❌ Please provide a valid positive number!');
                return;
            }
            if (tokenType === 'mute') {
                this.dataManager.setRotatingShopConfig(message.guild.id, { muteTokenPrice: value });
                await this.safeReply(message, `✅ Mute token price set to **${value.toLocaleString()}** 💰!`);
            }
            else {
                this.dataManager.setRotatingShopConfig(message.guild.id, { nicknameTokenPrice: value });
                await this.safeReply(message, `✅ Nickname token price set to **${value.toLocaleString()}** 💰!`);
            }
        }
        else {
            // Duration setting - support both seconds (s) and minutes (m)
            const durationStr = args[2].toLowerCase();
            let duration;
            let durationText;
            if (durationStr.endsWith('s')) {
                const seconds = parseInt(durationStr.slice(0, -1));
                if (isNaN(seconds) || seconds <= 0) {
                    await this.safeReply(message, '❌ Please provide a valid positive number! Format: `5s` for 5 seconds or `1m` for 1 minute');
                    return;
                }
                duration = seconds * 1000;
                durationText = `${seconds} second${seconds !== 1 ? 's' : ''}`;
            }
            else if (durationStr.endsWith('m')) {
                const minutes = parseInt(durationStr.slice(0, -1));
                if (isNaN(minutes) || minutes <= 0) {
                    await this.safeReply(message, '❌ Please provide a valid positive number! Format: `5s` for 5 seconds or `1m` for 1 minute');
                    return;
                }
                duration = minutes * 60000;
                durationText = `${minutes} minute${minutes !== 1 ? 's' : ''}`;
            }
            else {
                // Default to minutes if no suffix
                const value = parseInt(durationStr);
                if (isNaN(value) || value <= 0) {
                    await this.safeReply(message, '❌ Please provide a valid duration! Format: `5s` for 5 seconds or `1m` for 1 minute');
                    return;
                }
                duration = value * 60000;
                durationText = `${value} minute${value !== 1 ? 's' : ''}`;
            }
            if (tokenType === 'mute') {
                this.dataManager.setRotatingShopConfig(message.guild.id, { muteTokenDuration: duration });
                await this.safeReply(message, `✅ Mute token duration set to **${durationText}**!`);
            }
            else {
                this.dataManager.setRotatingShopConfig(message.guild.id, { nicknameTokenDuration: duration });
                await this.safeReply(message, `✅ Nickname token duration set to **${durationText}**!`);
            }
        }
    }
    async handleFindChat(message) {
        if (!message.guild)
            return;
        const settings = this.dataManager.getServerSettings(message.guild.id);
        if (!settings.dismegleEnabled) {
            await this.safeReply(message, '❌ Dismegle features are disabled on this server!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (user.activeChatSession) {
            await this.safeReply(message, '❌ You\'re already in a chat! Use `?leave` to exit first.');
            return;
        }
        const queue = this.dataManager.getMatchQueue(message.guild.id);
        if (queue['1v1'].includes(message.author.id)) {
            await this.safeReply(message, '⏳ You\'re already in the queue! Please wait...');
            return;
        }
        if (queue['1v1'].length > 0) {
            const partnerId = queue['1v1'].shift();
            this.dataManager.setMatchQueue(message.guild.id, queue);
            if (partnerId === message.author.id) {
                queue['1v1'].push(message.author.id);
                this.dataManager.setMatchQueue(message.guild.id, queue);
                await this.safeReply(message, '⏳ Searching for a chat partner...');
                return;
            }
            await this.createChatSession(message.guild, [message.author.id, partnerId], '1v1');
        }
        else {
            queue['1v1'].push(message.author.id);
            this.dataManager.setMatchQueue(message.guild.id, queue);
            await this.safeReply(message, '⏳ Searching for a chat partner...');
        }
    }
    async handleFindGroup(message) {
        if (!message.guild)
            return;
        const settings = this.dataManager.getServerSettings(message.guild.id);
        if (!settings.dismegleEnabled) {
            await this.safeReply(message, '❌ Dismegle features are disabled on this server!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (user.activeChatSession) {
            await this.safeReply(message, '❌ You\'re already in a chat! Use `?leave` to exit first.');
            return;
        }
        const queue = this.dataManager.getMatchQueue(message.guild.id);
        if (queue['group'].includes(message.author.id)) {
            await this.safeReply(message, '⏳ You\'re already in the queue! Please wait...');
            return;
        }
        queue['group'].push(message.author.id);
        this.dataManager.setMatchQueue(message.guild.id, queue);
        if (queue['group'].length >= 4) {
            const members = queue['group'].splice(0, 4);
            this.dataManager.setMatchQueue(message.guild.id, queue);
            await this.createChatSession(message.guild, members, 'group');
        }
        else {
            await this.safeReply(message, `⏳ Group chat queue (${queue['group'].length}/4)... Waiting for more users!`);
        }
    }
    async handleFindVoice(message) {
        if (!message.guild)
            return;
        const settings = this.dataManager.getServerSettings(message.guild.id);
        if (!settings.dismegleEnabled) {
            await this.safeReply(message, '❌ Dismegle features are disabled on this server!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (user.activeChatSession) {
            await this.safeReply(message, '❌ You\'re already in a chat! Use `?leave` to exit first.');
            return;
        }
        const queue = this.dataManager.getMatchQueue(message.guild.id);
        if (queue['1v1voice'].includes(message.author.id)) {
            await this.safeReply(message, '⏳ You\'re already in the queue! Please wait...');
            return;
        }
        if (queue['1v1voice'].length > 0) {
            const partnerId = queue['1v1voice'].shift();
            this.dataManager.setMatchQueue(message.guild.id, queue);
            if (partnerId === message.author.id) {
                queue['1v1voice'].push(message.author.id);
                this.dataManager.setMatchQueue(message.guild.id, queue);
                await this.safeReply(message, '⏳ Searching for a voice chat partner...');
                return;
            }
            await this.createChatSession(message.guild, [message.author.id, partnerId], '1v1voice');
        }
        else {
            queue['1v1voice'].push(message.author.id);
            this.dataManager.setMatchQueue(message.guild.id, queue);
            await this.safeReply(message, '⏳ Searching for a voice chat partner...');
        }
    }
    async handleFindGroupVoice(message) {
        if (!message.guild)
            return;
        const settings = this.dataManager.getServerSettings(message.guild.id);
        if (!settings.dismegleEnabled) {
            await this.safeReply(message, '❌ Dismegle features are disabled on this server!');
            return;
        }
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (user.activeChatSession) {
            await this.safeReply(message, '❌ You\'re already in a chat! Use `?leave` to exit first.');
            return;
        }
        const queue = this.dataManager.getMatchQueue(message.guild.id);
        if (queue['groupvoice'].includes(message.author.id)) {
            await this.safeReply(message, '⏳ You\'re already in the queue! Please wait...');
            return;
        }
        queue['groupvoice'].push(message.author.id);
        this.dataManager.setMatchQueue(message.guild.id, queue);
        if (queue['groupvoice'].length >= 4) {
            const members = queue['groupvoice'].splice(0, 4);
            this.dataManager.setMatchQueue(message.guild.id, queue);
            await this.createChatSession(message.guild, members, 'groupvoice');
        }
        else {
            await this.safeReply(message, `⏳ Group voice queue (${queue['groupvoice'].length}/4)... Waiting for more users!`);
        }
    }
    removeUserFromAllQueues(guildId, userId) {
        const queue = this.dataManager.getMatchQueue(guildId);
        for (const queueType of ['1v1', 'group', '1v1voice', 'groupvoice']) {
            const index = queue[queueType].indexOf(userId);
            if (index > -1) {
                queue[queueType].splice(index, 1);
            }
        }
        this.dataManager.setMatchQueue(guildId, queue);
    }
    async createChatSession(guild, userIds, type) {
        for (const userId of userIds) {
            this.removeUserFromAllQueues(guild.id, userId);
        }
        try {
            const panelData = this.dataManager['data'].dismeglePanels?.[guild.id];
            if (!panelData) {
                console.error('No panel channel found for Dismegle');
                return;
            }
            const panelChannel = await guild.channels.fetch(panelData.channelId);
            if (!panelChannel || !panelChannel.isTextBased()) {
                console.error('Panel channel not found or not text-based');
                return;
            }
            const sessionId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
            const isVoice = type === '1v1voice' || type === 'groupvoice';
            const usernames = await Promise.all(userIds.map(async (id) => {
                try {
                    const member = await guild.members.fetch(id);
                    return member.user.username;
                }
                catch {
                    return 'User';
                }
            }));
            const threadName = usernames.join(' & ');
            const thread = await panelChannel.threads.create({
                name: `💬 ${threadName.substring(0, 90)}`,
                type: discord_js_1.ChannelType.PrivateThread,
                invitable: false,
                reason: 'Dismegle private chat session'
            });
            let voiceChannel = null;
            if (isVoice) {
                try {
                    let category = guild.channels.cache.find((c) => c.name === 'Dismegle Voice' && c.type === 4);
                    if (!category) {
                        category = await guild.channels.create({
                            name: 'Dismegle Voice',
                            type: 4
                        });
                    }
                    voiceChannel = await guild.channels.create({
                        name: `🎤 ${threadName.substring(0, 90)}`,
                        type: 2,
                        parent: category.id,
                        permissionOverwrites: [
                            {
                                id: guild.id,
                                deny: ['ViewChannel']
                            },
                            ...userIds.map(id => ({
                                id: id,
                                allow: ['ViewChannel', 'Connect', 'Speak']
                            }))
                        ]
                    });
                }
                catch (error) {
                    console.error('Error creating voice channel:', error);
                }
            }
            const sessions = this.dataManager.getChatSessions();
            sessions.push({
                id: sessionId,
                guildId: guild.id,
                type,
                users: userIds,
                channelId: thread.id,
                voiceChannelId: voiceChannel?.id,
                startTime: Date.now(),
                lastActivityTime: Date.now(),
                isThread: true,
                threadId: thread.id,
                messages: []
            });
            this.dataManager.setChatSessions(sessions);
            for (const userId of userIds) {
                const user = this.dataManager.getUser(guild.id, userId);
                user.activeChatSession = sessionId;
            }
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFF1493)
                .setTitle('🎲 Chat Session Started!')
                .setDescription(`You've been matched!\n\n` +
                `**Type:** ${type === '1v1' ? '1-on-1 Text' : type === 'group' ? 'Group Text' : type === '1v1voice' ? '1-on-1 Voice' : 'Group Voice'}\n` +
                `**Users:** ${userIds.length}\n\n` +
                `💬 Start chatting now!\n` +
                (isVoice ? `🎤 Join the voice channel to talk!\n` : '') +
                `**Commands:**\n` +
                `• \`?save\` - Export chat log to your DMs\n` +
                `• \`?leave\` - End chat and earn rewards!`);
            await thread.send({ content: userIds.map(id => `<@${id}>`).join(' '), embeds: [embed] });
        }
        catch (error) {
            console.error('Error creating chat session:', error);
        }
    }
    async handleLeaveChat(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.activeChatSession) {
            this.removeUserFromAllQueues(message.guild.id, message.author.id);
            await this.safeReply(message, '❌ You\'re not in a chat session! (Removed you from any queues)');
            return;
        }
        const sessions = this.dataManager.getChatSessions();
        const sessionIndex = sessions.findIndex(s => s.id === user.activeChatSession);
        if (sessionIndex === -1) {
            user.activeChatSession = undefined;
            await this.safeReply(message, '❌ Chat session not found!');
            return;
        }
        const session = sessions[sessionIndex];
        const duration = Math.floor((Date.now() - session.startTime) / 1000 / 60);
        const reward = Math.max(100, duration * 50);
        try {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFF6B6B)
                .setTitle('👋 Chat Ended')
                .setDescription(`Thanks for chatting!\n⏱️ Duration: ${duration} minute(s)\n💰 Reward: ${reward.toLocaleString()} currency each!`);
            if (session.isThread && session.threadId) {
                const thread = await message.guild.channels.fetch(session.threadId);
                if (thread && thread.isThread()) {
                    await thread.send({ embeds: [embed] });
                    setTimeout(async () => {
                        try {
                            await thread.setArchived(true);
                            await thread.setLocked(true);
                        }
                        catch (err) {
                            console.error('Error archiving thread:', err);
                        }
                    }, 10000);
                }
            }
            else {
                const channel = await message.guild.channels.fetch(session.channelId);
                if (channel) {
                    await channel.send({ embeds: [embed] });
                    setTimeout(async () => {
                        try {
                            await channel.delete();
                        }
                        catch (err) {
                            console.error('Error deleting channel:', err);
                        }
                    }, 10000);
                }
            }
            if (session.voiceChannelId) {
                try {
                    const voiceChannel = await message.guild.channels.fetch(session.voiceChannelId);
                    if (voiceChannel) {
                        setTimeout(async () => {
                            try {
                                await voiceChannel.delete();
                            }
                            catch (err) {
                                console.error('Error deleting voice channel:', err);
                            }
                        }, 10000);
                    }
                }
                catch (error) {
                    console.error('Error fetching voice channel:', error);
                }
            }
        }
        catch (error) {
            console.error('Error ending chat:', error);
        }
        const settings = this.dataManager.getServerSettings(message.guild.id);
        for (const userId of session.users) {
            const u = this.dataManager.getUser(message.guild.id, userId);
            u.activeChatSession = undefined;
            if (!u.chatsCompleted)
                u.chatsCompleted = 0;
            if (!u.totalChatTime)
                u.totalChatTime = 0;
            u.chatsCompleted++;
            u.totalChatTime += duration;
            if (settings.currencySystemEnabled) {
                this.dataManager.addCurrencyRaw(message.guild.id, userId, reward);
            }
        }
        sessions.splice(sessionIndex, 1);
        this.dataManager.setChatSessions(sessions);
        await this.safeReply(message, `✅ Chat ended! You earned **${reward.toLocaleString()}** 💰`);
    }
    async handlePanel(message) {
        if (!message.guild)
            return;
        if (!this.isOwnerOrManager(message)) {
            await this.safeReply(message, '❌ Only server owners or managers can create Dismegle panels!');
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xFF1493)
            .setTitle('🎲 DISMEGLE - Random Chat Matching')
            .setDescription('**Welcome to Dismegle!**\n\n' +
            'Click a button below to join a queue and get matched with random users!\n\n' +
            '💬 **Text Chat** - Match for text conversations\n' +
            '🎤 **Voice Chat** - Match for voice conversations\n\n' +
            '**How it works:**\n' +
            '1. Click a button to join the queue\n' +
            '2. Wait for a match\n' +
            '3. Chat in a private thread\n' +
            '4. Use `?leave` to end and earn rewards!\n\n' +
            '**Other commands:**\n' +
            '• `?interests add [tags]` - Add interests for better matching\n' +
            '• `?save` - Export chat logs to your DMs\n' +
            '• `?leave` - Leave current chat session')
            .setFooter({ text: 'Earn currency based on chat duration!' });
        const row = new discord_js_1.ActionRowBuilder()
            .addComponents(new discord_js_1.ButtonBuilder()
            .setCustomId('dismegle_text')
            .setLabel('💬 Text Chat')
            .setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder()
            .setCustomId('dismegle_voice')
            .setLabel('🎤 Voice Chat')
            .setStyle(discord_js_1.ButtonStyle.Success));
        if (!message.channel.isSendable()) {
            await this.safeReply(message, '❌ Cannot send panel in this channel type!');
            return;
        }
        const panelMessage = await message.channel.send({ embeds: [embed], components: [row] });
        if (!this.dataManager['data'].dismeglePanels) {
            this.dataManager['data'].dismeglePanels = {};
        }
        this.dataManager['data'].dismeglePanels[message.guild.id] = {
            channelId: message.channel.id,
            messageId: panelMessage.id
        };
        this.dataManager['markDirty']();
        await this.safeReply(message, '✅ Dismegle panel created!');
    }
    async handleSaveChat(message) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.activeChatSession) {
            await this.safeReply(message, '❌ You\'re not in an active chat session!');
            return;
        }
        const sessions = this.dataManager.getChatSessions();
        const session = sessions.find(s => s.id === user.activeChatSession);
        if (!session || !session.messages || session.messages.length === 0) {
            await this.safeReply(message, '❌ No messages to save yet!');
            return;
        }
        try {
            let chatLog = `Dismegle Chat Log\n`;
            chatLog += `Session ID: ${session.id}\n`;
            chatLog += `Started: ${new Date(session.startTime).toLocaleString()}\n`;
            chatLog += `Type: ${session.type}\n`;
            chatLog += `Users: ${session.users.length}\n`;
            chatLog += `\n${'='.repeat(50)}\n\n`;
            for (const msg of session.messages) {
                const timestamp = new Date(msg.timestamp).toLocaleTimeString();
                const username = await message.guild.members.fetch(msg.userId).then(m => m.user.username).catch(() => 'Unknown User');
                chatLog += `[${timestamp}] ${username}: ${msg.content}\n`;
            }
            const buffer = Buffer.from(chatLog, 'utf-8');
            await message.author.send({
                content: '📝 Here\'s your chat log!',
                files: [{
                        attachment: buffer,
                        name: `dismegle-chat-${session.id}.txt`
                    }]
            });
            await this.safeReply(message, '✅ Chat log sent to your DMs!');
        }
        catch (error) {
            console.error('Error saving chat:', error);
            await this.safeReply(message, '❌ Failed to send chat log. Make sure your DMs are open!');
        }
    }
    async handleFindChatWithInterests(guild, userId) {
        const user = this.dataManager.getUser(guild.id, userId);
        const queue = this.dataManager.getMatchQueue(guild.id);
        if (queue['1v1'].includes(userId))
            return;
        const bestMatch = this.findBestInterestMatch(guild.id, userId, queue['1v1']);
        if (bestMatch) {
            const partnerId = bestMatch;
            const index = queue['1v1'].indexOf(partnerId);
            queue['1v1'].splice(index, 1);
            this.dataManager.setMatchQueue(guild.id, queue);
            await this.createChatSession(guild, [userId, partnerId], '1v1');
        }
        else {
            queue['1v1'].push(userId);
            this.dataManager.setMatchQueue(guild.id, queue);
        }
    }
    async handleFindVoiceWithInterests(guild, userId) {
        const user = this.dataManager.getUser(guild.id, userId);
        const queue = this.dataManager.getMatchQueue(guild.id);
        if (queue['1v1voice'].includes(userId))
            return;
        const bestMatch = this.findBestInterestMatch(guild.id, userId, queue['1v1voice']);
        if (bestMatch) {
            const partnerId = bestMatch;
            const index = queue['1v1voice'].indexOf(partnerId);
            queue['1v1voice'].splice(index, 1);
            this.dataManager.setMatchQueue(guild.id, queue);
            await this.createChatSession(guild, [userId, partnerId], '1v1voice');
        }
        else {
            queue['1v1voice'].push(userId);
            this.dataManager.setMatchQueue(guild.id, queue);
        }
    }
    findBestInterestMatch(guildId, userId, queue) {
        if (queue.length === 0)
            return null;
        const user = this.dataManager.getUser(guildId, userId);
        const userInterests = user.interests || [];
        const userBlockedUsers = user.blockedUsers || [];
        const availableQueue = queue.filter(candidateId => {
            const candidate = this.dataManager.getUser(guildId, candidateId);
            const candidateBlockedUsers = candidate.blockedUsers || [];
            return !userBlockedUsers.includes(candidateId) && !candidateBlockedUsers.includes(userId);
        });
        if (availableQueue.length === 0)
            return null;
        if (userInterests.length === 0) {
            return availableQueue[0];
        }
        let bestMatch = null;
        let highestScore = -1;
        for (const candidateId of availableQueue) {
            const candidate = this.dataManager.getUser(guildId, candidateId);
            const candidateInterests = candidate.interests || [];
            const commonInterests = userInterests.filter(i => candidateInterests.includes(i));
            const score = commonInterests.length;
            if (score > highestScore) {
                highestScore = score;
                bestMatch = candidateId;
            }
        }
        return bestMatch || availableQueue[0];
    }
    async handleInterests(message, args) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.interests) {
            user.interests = [];
        }
        if (args.length === 0) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0x9B59B6)
                .setTitle('🎯 Your Interests')
                .setDescription(user.interests.length > 0
                ? `**Your interests:**\n${user.interests.map(i => `• ${i}`).join('\n')}`
                : 'You haven\'t added any interests yet!\n\n**Add interests to get better matches!**')
                .addFields({
                name: 'Commands',
                value: '`?interests add cooking, anime, gaming` - Add interests\n' +
                    '`?interests remove cooking` - Remove an interest\n' +
                    '`?interests clear` - Clear all interests'
            });
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        const subcommand = args[0].toLowerCase();
        if (subcommand === 'add') {
            const interestsToAdd = args.slice(1).join(' ').split(',').map(i => i.trim().toLowerCase()).filter(i => i.length > 0);
            if (interestsToAdd.length === 0) {
                await this.safeReply(message, '❌ Please provide interests to add!\nExample: `?interests add cooking, anime, gaming`');
                return;
            }
            const added = [];
            for (const interest of interestsToAdd) {
                if (!user.interests.includes(interest)) {
                    user.interests.push(interest);
                    added.push(interest);
                }
            }
            if (added.length > 0) {
                await this.safeReply(message, `✅ Added interests: ${added.join(', ')}\n💡 You'll now be matched with users who share these interests!`);
            }
            else {
                await this.safeReply(message, '❌ All those interests are already in your list!');
            }
        }
        else if (subcommand === 'remove') {
            const interestToRemove = args.slice(1).join(' ').trim().toLowerCase();
            if (!interestToRemove) {
                await this.safeReply(message, '❌ Please specify an interest to remove!\nExample: `?interests remove cooking`');
                return;
            }
            const index = user.interests.indexOf(interestToRemove);
            if (index > -1) {
                user.interests.splice(index, 1);
                await this.safeReply(message, `✅ Removed interest: **${interestToRemove}**`);
            }
            else {
                await this.safeReply(message, '❌ That interest is not in your list!');
            }
        }
        else if (subcommand === 'clear') {
            user.interests = [];
            await this.safeReply(message, '✅ Cleared all your interests!');
        }
        else {
            await this.safeReply(message, '❌ Invalid subcommand! Use: `add`, `remove`, or `clear`');
        }
    }
    async handleFlag(message, args) {
        if (!message.guild)
            return;
        const user = this.dataManager.getUser(message.guild.id, message.author.id);
        if (!user.blockedUsers) {
            user.blockedUsers = [];
        }
        if (args.length === 0) {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('🚫 Blocked Users')
                .setDescription(user.blockedUsers.length > 0
                ? `**You won't be matched with:**\n${user.blockedUsers.map(id => `• <@${id}>`).join('\n')}`
                : 'You haven\'t blocked anyone yet!\n\n**Block users to avoid being matched with them!**')
                .addFields({
                name: 'Commands',
                value: '`?flag @user` - Block a user from matching with you\n' +
                    '`?flag <userID>` - Block by user ID\n' +
                    '`?flag list` - View your blocked users\n' +
                    '`?flag clear` - Unblock all users'
            });
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        const subcommand = args[0].toLowerCase();
        if (subcommand === 'list') {
            const embed = new discord_js_1.EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('🚫 Blocked Users')
                .setDescription(user.blockedUsers.length > 0
                ? `**You won't be matched with:**\n${user.blockedUsers.map(id => `• <@${id}>`).join('\n')}`
                : 'You haven\'t blocked anyone yet!');
            await this.safeReply(message, { embeds: [embed] });
            return;
        }
        if (subcommand === 'clear') {
            user.blockedUsers = [];
            await this.safeReply(message, '✅ Cleared all blocked users! You can now be matched with anyone.');
            return;
        }
        const mentionedUser = message.mentions.users.first();
        let targetId = null;
        if (mentionedUser) {
            targetId = mentionedUser.id;
        }
        else if (args[0].match(/^\d+$/)) {
            targetId = args[0];
        }
        if (!targetId) {
            await this.safeReply(message, '❌ Please mention a user or provide their user ID!\nExample: `?flag @user` or `?flag 123456789`');
            return;
        }
        if (targetId === message.author.id) {
            await this.safeReply(message, '❌ You can\'t block yourself!');
            return;
        }
        try {
            await message.guild.members.fetch(targetId);
        }
        catch {
            await this.safeReply(message, '❌ User not found in this server!');
            return;
        }
        if (user.blockedUsers.includes(targetId)) {
            user.blockedUsers = user.blockedUsers.filter(id => id !== targetId);
            await this.safeReply(message, `✅ Unblocked <@${targetId}>! You can now be matched with them.`);
        }
        else {
            user.blockedUsers.push(targetId);
            await this.safeReply(message, `🚫 Blocked <@${targetId}>! You won't be matched with them in Dismegle.`);
        }
    }
    async handleSticker(message, args) {
        if (!message.guild)
            return;
        if (!message.member?.permissions.has(discord_js_1.PermissionFlagsBits.ManageGuildExpressions) &&
            !message.member?.permissions.has(discord_js_1.PermissionFlagsBits.Administrator)) {
            await this.safeReply(message, '❌ You need **Manage Expressions** or **Administrator** permission to add stickers!');
            return;
        }
        const botMember = await message.guild.members.fetchMe();
        if (!botMember.permissions.has(discord_js_1.PermissionFlagsBits.ManageGuildExpressions)) {
            await this.safeReply(message, '❌ I need **Manage Expressions** permission to create stickers!');
            return;
        }
        if (args.length < 2) {
            await this.safeReply(message, '❌ Usage: `?sticker <url> <name>`\nExample: `?sticker https://tenor.com/view/cat-gif funny_cat`');
            return;
        }
        let url = args[0];
        const rawName = args.slice(1).join('_');
        const stickerName = rawName.replace(/[^a-zA-Z0-9_]/g, '_').substring(0, 30);
        if (!stickerName || stickerName.length < 2) {
            await this.safeReply(message, '❌ Sticker name must be at least 2 characters (alphanumeric and underscores only)!');
            return;
        }
        if (!url.match(/^https?:\/\/.+/i)) {
            await this.safeReply(message, '❌ Please provide a valid URL!');
            return;
        }
        if (!message.channel.isSendable())
            return;
        const statusMsg = await message.channel.send('⏳ Processing animated sticker... This may take a moment!');
        let inputFile = null;
        let outputFile = null;
        try {
            if (url.includes('tenor.com') && !url.match(/\.(gif|png|jpg|webp)$/i)) {
                try {
                    const pageResponse = await axios_1.default.get(url, {
                        headers: { 'User-Agent': 'Mozilla/5.0' },
                        timeout: 10000
                    });
                    const gifMatch = pageResponse.data.match(/"contentUrl":"([^"]+)"/);
                    if (gifMatch) {
                        url = JSON.parse(`"${gifMatch[1]}"`);
                    }
                    else {
                        const altMatch = pageResponse.data.match(/https:\/\/media[0-9]*\.tenor\.com\/[^"]+\.gif/);
                        if (altMatch) {
                            url = altMatch[0];
                        }
                    }
                }
                catch (tenorError) {
                    console.error('Tenor extraction error:', tenorError);
                }
            }
            else if (url.includes('giphy.com') && !url.match(/\.(gif|png|jpg|webp)$/i)) {
                try {
                    const pageResponse = await axios_1.default.get(url, {
                        headers: { 'User-Agent': 'Mozilla/5.0' },
                        timeout: 10000
                    });
                    const gifMatch = pageResponse.data.match(/"url":"(https:\/\/media[0-9]*\.giphy\.com\/media\/[^"]+\.gif)"/);
                    if (gifMatch) {
                        url = JSON.parse(`"${gifMatch[1]}"`);
                    }
                }
                catch (giphyError) {
                    console.error('Giphy extraction error:', giphyError);
                }
            }
            const tempDir = path.join(process.cwd(), 'temp_stickers');
            if (!fs.existsSync(tempDir)) {
                fs.mkdirSync(tempDir, { recursive: true });
            }
            const timestamp = Date.now();
            const randomId = Math.random().toString(36).substring(7);
            inputFile = path.join(tempDir, `input_${timestamp}_${randomId}`);
            outputFile = path.join(tempDir, `output_${timestamp}_${randomId}.gif`);
            const response = await axios_1.default.get(url, {
                responseType: 'arraybuffer',
                timeout: 15000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });
            fs.writeFileSync(inputFile, response.data);
            const compressionSettings = [
                { fps: 30, scale: 320 },
                { fps: 25, scale: 320 },
                { fps: 20, scale: 320 },
                { fps: 18, scale: 320 },
                { fps: 15, scale: 320 },
                { fps: 12, scale: 320 },
                { fps: 10, scale: 320 },
                { fps: 8, scale: 320 },
                { fps: 6, scale: 320 },
                { fps: 5, scale: 300 },
                { fps: 4, scale: 280 },
                { fps: 3, scale: 260 },
                { fps: 2, scale: 240 }
            ];
            let stats = null;
            let success = false;
            for (const { fps, scale } of compressionSettings) {
                await execPromise(`ffmpeg -y -i ${inputFile.replace(/[^a-zA-Z0-9_\/.-]/g, '')} -vf "scale=${scale}:${scale}:force_original_aspect_ratio=decrease,pad=${scale}:${scale}:(ow-iw)/2:(oh-ih)/2,fps=${fps}" -loop 0 ${outputFile.replace(/[^a-zA-Z0-9_\/.-]/g, '')}`);
                stats = fs.statSync(outputFile);
                if (stats.size <= 512000) {
                    success = true;
                    break;
                }
            }
            if (!success) {
                throw new Error('Unable to compress GIF under 512KB - please try a shorter or simpler GIF');
            }
            const stickerData = fs.readFileSync(outputFile);
            const sticker = await message.guild.stickers.create({
                file: stickerData,
                name: stickerName,
                tags: 'bot',
                description: `By ${message.author.username}`
            });
            await statusMsg.edit(`✅ Animated sticker **${stickerName}** created successfully! 🎉`);
            try {
                if (message.channel.isSendable()) {
                    await message.channel.send({ stickers: [sticker.id] });
                }
            }
            catch (previewError) {
                console.error('Preview error:', previewError);
            }
        }
        catch (error) {
            console.error('Sticker creation error:', error);
            let errorMsg = 'Unknown error';
            if (error.message?.includes('413') || error.message?.includes('File too large')) {
                errorMsg = 'File too large (>512KB)';
            }
            else if (error.message?.includes('timeout')) {
                errorMsg = 'Download timeout - URL may be too slow';
            }
            else if (error.code === 'ENOENT' || error.message?.includes('ENOENT')) {
                errorMsg = 'FFmpeg error - file processing failed';
            }
            else if (error.message?.includes('End of file') || error.message?.includes('Error opening input')) {
                errorMsg = 'Invalid or corrupted file - please try a different URL';
            }
            else if (error.message) {
                errorMsg = error.message.substring(0, 200);
            }
            await statusMsg.edit(`❌ Failed to create sticker: ${errorMsg}`);
        }
        finally {
            try {
                if (inputFile && fs.existsSync(inputFile))
                    fs.unlinkSync(inputFile);
                if (outputFile && fs.existsSync(outputFile))
                    fs.unlinkSync(outputFile);
                const tempOutput = `${outputFile}.temp.gif`;
                if (fs.existsSync(tempOutput))
                    fs.unlinkSync(tempOutput);
            }
            catch (cleanupError) {
                console.error('Cleanup error:', cleanupError);
            }
        }
    }
}
exports.CommandHandler = CommandHandler;
