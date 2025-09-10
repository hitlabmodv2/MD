// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: dxyz
// ⚡ Plugin: menu.js

const more = String.fromCharCode(8206)
const readmore = more.repeat(4001)

let rin = {
    help: [],
    command: ["menu", "rinmenu", "allmenu"],
    tags: ["run"],
    code: async (m, {
        conn,
        text,
        isROwner,
        usedPrefix,
        command
    }) => {
        function getPluginsByTags(selectedTags = []) {
            const tagCount = {};
            const tagHelpMapping = {};

            const selectedTagsLower = selectedTags.map(tag => tag.toLowerCase());

            Object.keys(pg.plugins)
                .filter(pluginName => !pg.plugins[pluginName].disabled)
                .forEach(pluginName => {
                    const plugin = pg.plugins[pluginName];
                    const tagsArray = Array.isArray(plugin.tags) ? plugin.tags : [];
                    const helpArray = Array.isArray(plugin.help) ? plugin.help : [plugin.help];

                    tagsArray.forEach(tag => {
                        if (!tag) return;

                        const tagLower = tag.toLowerCase();

                        if (selectedTags.length > 0 && !selectedTagsLower.includes(tagLower)) {
                            return;
                        }

                        if (tagCount[tag]) {
                            tagCount[tag]++;
                            tagHelpMapping[tag].push(...helpArray);
                        } else {
                            tagCount[tag] = 1;
                            tagHelpMapping[tag] = [...helpArray];
                        }
                    });
                });

            if (Object.keys(tagCount).length === 0) {
                return "No plugins found with the specified tags.";
            }

            return Object.keys(tagCount)
                .map(tag => {
                    const helpList = tagHelpMapping[tag]
                        .filter(helpItem => {
                            // Filter out hint and surrender commands
                            const hintCommands = ['hint', 'nyerah', 'hintgambar', 'nyerahgambar', 'hintbendera', 'nyerahbendera', 
                                                'hintfamily', 'nyerahfamily', 'hintasah', 'nyerahasah', 'hintcak', 'nyerahcak',
                                                'hintmath', 'nyerahmath', 'hintlagu', 'nyerahlagu', 'hintsusun', 'nyerahsusun',
                                                'hintsiapa', 'nyerahsiapa', 'hintkartun', 'nyerahkartun', 'hinthewan', 'nyerahhewan',
                                                'hintlogo', 'nyerahlogo', 'hintkimia', 'nyerahkimia', 'hintkab', 'nyerahkab',
                                                'hintgame', 'nyerahgame', 'hinthero', 'nyerahhero', 'hintjkt', 'nyerahjkt',
                                                'hintkalimat', 'nyerahkalimat', 'hintlirik', 'nyerahlirik', 'hinttebakan', 'nyerahtebakan',
                                                'hintwarna', 'nyerahwarna', 'hinttekateki', 'nyerahtekateki', 'hintcc', 'nyerahcc',
                                                'hintlengkapi', 'nyerahlengkapi', 'hintsurah', 'nyerahsurah', 'hintff', 'nyerahff',
                                                'hintkata', 'nyerahkata'];
                            return !hintCommands.includes(helpItem);
                        })
                        .map((helpItem, index) => `│ ${String(index + 1).padStart(2, '0')}. ${usedPrefix}${helpItem}`)
                        .join("\n");

                    return `
┌─────────────────────────┐
│    📂 *${tag.toUpperCase()}*    │
├─────────────────────────┤
${helpList}
└─────────────────────────┘`;
                })
                .join("\n\n");
        }

        // User info
        const user = {
            name: m.pushName || 'User',
            number: (m.sender || '').split('@')[0] || '62xxx-xxx-xxx',
            limit: db.data.users[m.sender].limit,
            status: isROwner ? 'Pemilik' : 'Orang Bisaa'
        };

        // Bot info - Handle config.owner properly
        const botNumber = Array.isArray(config.owner) ?
            config.owner[0] :
            typeof config.owner === 'string' ?
            config.owner :
            '62xxx-xxx-xxx';
        const cleanBotNumber = botNumber.replace('@s.whatsapp.net', '').split('@')[0];

        const botInfo = {
            name: config.name || 'rin-okumura-bot',
            number: cleanBotNumber
        };

        // Main menu design - improved
        // Hitung total fitur/commands otomatis
        const totalPlugins = Object.keys(pg.plugins).filter(pluginName => !pg.plugins[pluginName].disabled).length;
        const totalCommands = Object.keys(pg.plugins)
            .filter(pluginName => !pg.plugins[pluginName].disabled)
            .reduce((total, pluginName) => {
                const plugin = pg.plugins[pluginName];
                const helpArray = Array.isArray(plugin.help) ? plugin.help : [plugin.help].filter(Boolean);
                return total + helpArray.length;
            }, 0);

        const demonSlayerHeader = `
╭─────────────────────╮
│   🌸 *KASHIWADA-SAN* 🌸   │ 
│    ✨ WhatsApp Bot ✨    │
╰─────────────────────╯

🎋 *Konnichiwa! Selamat datang ${user.name}!*
*${config.name}* by *${config.ownername}*

📊 *Status:* ${totalPlugins} Plugin | ${totalCommands} Commands
⚡ *Online* • ${new Date().toLocaleString('id-ID', {timeZone: 'Asia/Jakarta'})}
🎯 *Limit Anda:* ${user.limit} • 🏅 *Status:* ${user.status}

💡 *Pilih menu favorit Anda di bawah ini!*`;
        const teksdx = `
┌────────────────────┐
│ 🌸 *ARIGATOU* 🌸   │
│ Terima kasih telah │
│ menggunakan bot!   │
└────────────────────┘

💝 _"Bot untuk kemudahan Anda!"_ ✨`;

        const botInfoSection = `
┌────────────────────┐
│   🤖 *BOT INFO*    │
├────────────────────┤
│ 🏷️ Bot: ${botInfo.name} │
│ 📱 No: +${botInfo.number} │
│ ⚡ Status: 🟢 Online │
│ 🕐 ${new Date().toLocaleString('id-ID', {timeZone: 'Asia/Jakarta'})} │
└────────────────────┘${readmore}
`;

        const userInfoSection = `
┌────────────────────┐
│   👤 *USER INFO*   │
├────────────────────┤
│ 🏷️ ${user.name}     │
│ 📱 +${user.number}  │
│ 🎯 Limit: ${user.limit} │
│ 🏅 ${user.status}    │
└────────────────────┘
`;

        if (command === "allmenu") {
            await conn.delay(2000)
            // Tampilkan semua commands
            const allCommands = getPluginsByTags();

            const caption = `${demonSlayerHeader}

╭─────────────────────╮
│  📜 *ALL COMMANDS*  │
╰─────────────────────╯

${allCommands}

╭─────────────────────╮
│   💡 *TIPS CEPAT*  │
├─────────────────────┤
│ 🎯 \`.menu [tag]\`   │
│ 📋 \`.menu list\`    │
│ 👑 \`.menu owner\`   │
│ 🤖 \`.menu ai\`      │
│ 🎮 \`.menu game\`    │
│ 🛠️ \`.menu tools\`   │
╰─────────────────────╯

${teksdx}`;

            await conn.sendMessage(m.chat, {
                image: require('fs').readFileSync('./IMG_VID/img.jpg'),
                caption: caption,
                footer: `© ${config.name} • All Commands Menu`,
                buttons: [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    { buttonId: ".menu list", buttonText: { displayText: "📋 KATEGORI" }, type: 1 },
                    { buttonId: ".sc", buttonText: { displayText: "💻 SOURCE" }, type: 1 }
                ],
                contextInfo: {
                    mentionedJid: [...conn.parseMention(caption)],
                    isForwarded: true,
                    externalAdReply: {
                        mediaType: 1,
                        title: "📜 ALL COMMANDS MENU",
                        body: `${config.name} - Complete Command List`,
                        thumbnailUrl: config.menu.thumbnailUrl,
                        sourceUrl: config.link?.tt || "#",
                        renderLargerThumbnail: true,
                        showAdAttribution: true
                    },
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: config.saluran,
                        serverMessageId: 103,
                        newsletterName: config.name
                    }
                }
            }, { quoted: m });
        } else if (text === "all" || !text) {
            await conn.delay(2000)
            
            const caption = `${demonSlayerHeader}

╭─────────────────────╮
│      🚀 *QUICK ACCESS*    │
├─────────────────────┤
│ 🤖 AI Chat • 📥 Download     │
│ 🎮 Games • 🛠️ Tools • 👑 Owner │
│ 🎨 Sticker • 📋 All Menu    │
╰─────────────────────╯

${teksdx}`;

            // Button menu utama dengan nativeFlowInfo yang menarik
            await conn.sendMessage(m.chat, {
                image: require('fs').readFileSync('./IMG_VID/img.jpg'),
                caption: caption,
                footer: config.sticker.packname,
                buttons: [
                    { buttonId: ".sc", buttonText: { displayText: "💻 Source Code" }, type: 1 },
                    { buttonId: ".owner", buttonText: { displayText: "👑 Owner Menu" }, type: 1 },
                    {
                        buttonId: "action",
                        buttonText: { displayText: "📋 Show Menu" },
                        type: 4,
                        nativeFlowInfo: {
                            name: 'single_select',
                            paramsJson: JSON.stringify({
                                title: "📚 Pilih Menu Utama",
                                sections: [
                                    {
                                        title: `🗂️ List Menu Tersedia`,
                                        highlight_label: "Popular",
                                        rows: [{
                                            header: "📜 ALL MENU",
                                            title: "Show Menu All 🗳️",
                                            description: "Lihat semua command lengkap",
                                            id: `.allmenu`
                                        }]
                                    },
                                    {
                                        title: `✨ MENU PILIHAN UTAMA`,
                                        highlight_label: "Featured",
                                        rows: [
                                            { header: "🤖 AI Assistant", title: "Chat dengan AI", description: "GPT, Gemini, Claude & more", id: `.menu ai` },
                                            { header: "📥 Downloader", title: "Download Media", description: "YouTube, TikTok, Instagram, Spotify, Facebook, Pinterest, MediaFire + 27 Download Features", id: `.menu downloader` },
                                            { header: "🎮 Games & Quiz", title: "Mini Games", description: "36 Tebak-tebakan & Games: Kata, Gambar, Lagu, Logo, Hewan, Math, Brain Games & More", id: `.menu game` },
                                            { header: "🛠️ Tools & Utilities", title: "Berbagai Tools", description: "Converter, Generator, etc", id: `.menu tools` }
                                        ]
                                    },
                                    {
                                        title: `👥 ADMIN & MANAGEMENT`,
                                        highlight_label: "Advanced",
                                        rows: [
                                            { header: "👥 Group Manager", title: "Kelola Grup", description: "Admin tools & management", id: `.menu group` },
                                            { header: "👑 Owner Only", title: "Menu Owner", description: "Fitur khusus owner bot", id: `.menu owner` },
                                            { header: "🎨 Sticker Maker", title: "Buat Stiker", description: "Convert gambar jadi stiker", id: `.menu sticker` }
                                        ]
                                    },
                                    {
                                        title: `🌍 HIBURAN & INFORMASI`,
                                        highlight_label: "Fun",
                                        rows: [
                                            { header: "📺 Anime & Manga", title: "Konten Anime", description: "Info anime, manga, character", id: `.menu anime` },
                                            { header: "ℹ️ Information", title: "Info & Status", description: "Info bot, server, user", id: `.menu info` },
                                            { header: "🔞 NSFW Content", title: "Menu NSFW", description: "Konten dewasa (18+)", id: `.menu nsfw` }
                                        ]
                                    },
                                    {
                                        title: `🗂️ KATEGORI LENGKAP`,
                                        highlight_label: "All Categories",
                                        rows: [
                                            { header: "⚡ Run System", title: "Menu Run", description: "System & server commands", id: `.menu run` },
                                            { header: "👨‍💻 Advanced", title: "Menu Advanced", description: "Code execution & eval", id: `.menu advanced` },
                                            { header: "🌐 Internet", title: "Menu Internet", description: "Web scraping & search", id: `.menu internet` },
                                            { header: "📤 Uploader", title: "Menu Uploader", description: "Upload file services", id: `.menu uploader` },
                                            { header: "🔍 Get Data", title: "Menu Get", description: "Fetch & scraping tools", id: `.menu get` },
                                            { header: "👤 Main User", title: "Menu Main", description: "User features & status", id: `.menu main` },
                                            { header: "📋 List Kategori", title: "Daftar Kategori", description: "Lihat semua kategori tersedia", id: `.menu list` }
                                        ]
                                    }
                                ]
                            })
                        }
                    }
                ],
                contextInfo: {
                    mentionedJid: [...conn.parseMention(caption)],
                    isForwarded: true,
                    externalAdReply: {
                        mediaType: 1,
                        title: "🌸 KASHIWADA-SAN BOT 🌸",
                        body: "WhatsApp Bot Assistant - Menu Utama",
                        thumbnailUrl: config.menu.thumbnailUrl,
                        sourceUrl: config.link?.tt || "#",
                        renderLargerThumbnail: true,
                        showAdAttribution: true
                    },
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: config.saluran,
                        serverMessageId: 103,
                        newsletterName: config.name
                    }
                }
            }, { quoted: m });
        } else if (text === "list") {
            const allTags = [];
            Object.keys(pg.plugins).forEach(pluginName => {
                if (!pg.plugins[pluginName].disabled && pg.plugins[pluginName].tags) {
                    pg.plugins[pluginName].tags.forEach(tag => {
                        if (tag && !allTags.includes(tag.toLowerCase())) {
                            allTags.push(tag.toLowerCase());
                        }
                    });
                }
            });

            const caption = `
╭─────────────────────╮
│   🌸 DAFTAR KATEGORI 🌸   │
╰─────────────────────╯

📊 *Total:* ${allTags.length} kategori | ${Object.keys(pg.plugins).filter(p => !pg.plugins[p].disabled).length} commands
⚡ *Bot:* ${config.name} | *User:* ${user.name}

📝 *Pilih kategori dari menu interaktif di bawah ini*

${teksdx}`;

            // Buat sections untuk kategori dengan nativeFlowInfo
            const categoryRows = allTags.map(tag => {
                const emoji = {
                    'ai': '🤖',
                    'downloader': '📥', 
                    'dl': '📥',
                    'game': '🎮',
                    'tools': '🛠️',
                    'group': '👥',
                    'sticker': '🎨',
                    'anime': '📺',
                    'info': 'ℹ️',
                    'owner': '👑',
                    'nsfw': '🔞',
                    'uploader': '📤',
                    'internet': '🌐',
                    'advanced': '⚡'
                }[tag] || '📂';
                
                return {
                    header: `${emoji} ${tag.charAt(0).toUpperCase() + tag.slice(1)}`,
                    title: `Menu ${tag.charAt(0).toUpperCase() + tag.slice(1)}`,
                    description: `Lihat semua command ${tag}`,
                    id: `.menu ${tag}`
                };
            });

            await conn.sendMessage(m.chat, {
                image: require('fs').readFileSync('./IMG_VID/img.jpg'),
                caption: caption,
                footer: `© ${config.name} • Pilih kategori yang diinginkan`,
                buttons: [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    {
                        buttonId: "category_selection",
                        buttonText: { displayText: "📋 Pilih Kategori" },
                        type: 4,
                        nativeFlowInfo: {
                            name: 'single_select',
                            paramsJson: JSON.stringify({
                                title: "📚 Pilih Kategori Menu",
                                sections: [
                                    {
                                        title: `🗂️ Semua Kategori Tersedia`,
                                        highlight_label: "Pilih Menu",
                                        rows: categoryRows
                                    }
                                ]
                            })
                        }
                    }
                ],
                contextInfo: {
                    mentionedJid: [...conn.parseMention(caption)],
                    isForwarded: true,
                    externalAdReply: {
                        mediaType: 1,
                        title: "🌸 DAFTAR KATEGORI 🌸",
                        body: `${config.name} - Category List`,
                        thumbnailUrl: config.menu.thumbnailUrl,
                        sourceUrl: config.link?.tt || "#",
                        renderLargerThumbnail: true,
                        showAdAttribution: true
                    },
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: config.saluran,
                        serverMessageId: 103,
                        newsletterName: config.name
                    }
                }
            }, { quoted: m });
        } else if (text) {
            await conn.delay(2000)
            const tags = text.split(/[,\s]+/).filter(tag => tag.trim() !== '');
            const filteredCommands = getPluginsByTags(tags);
            const tagName = tags.join(', ').toUpperCase();

            // Header untuk kategori khusus dengan design yang lebih baik
            const categoryHeader = `
╭─────────────────────╮
│   🌸 ${tagName} MENU 🌸   │
╰─────────────────────╯

📋 *${tagName}* - ${Object.keys(pg.plugins).filter(p => !pg.plugins[p].disabled && pg.plugins[p].tags && pg.plugins[p].tags.some(t => tags.includes(t.toLowerCase()))).length} Commands Available
⚡ Bot: *${config.name}* | User: *${user.name}*`;

            // Buat button navigation berdasarkan kategori
            let categoryButtons = [];
            let quickActions = [];
            
            // Special handling untuk owner menu
            if (tags.includes('owner')) {
                quickActions = [
                    { header: "🔧 Bot Management", title: "Kelola Bot", description: "Restart, update, settings", id: ".restart" },
                    { header: "👥 User Management", title: "Kelola User", description: "Ban, unban, limit user", id: ".listuser" },
                    { header: "📊 Bot Statistics", title: "Statistik Bot", description: "Info server, penggunaan", id: ".botstatus" },
                    { header: "📁 File Manager", title: "Kelola File", description: "Upload, download files", id: ".listfile" },
                    { header: "🗄️ Database", title: "Kelola Database", description: "Backup, restore data", id: ".backup" }
                ];
            } else if (tags.includes('ai')) {
                quickActions = [
                    { header: "🤖 ChatGPT", title: "AI ChatGPT", description: "Chat dengan AI GPT", id: ".ai" },
                    { header: "🎨 AI Image", title: "Generate Gambar", description: "Buat gambar dengan AI", id: ".dalle" },
                    { header: "💬 Character AI", title: "Roleplay AI", description: "Chat dengan karakter AI", id: ".c" },
                    { header: "🧠 AI Assistant", title: "AI Helper", description: "Bantuan AI untuk tugas", id: ".gemini" }
                ];
            } else if (tags.includes('downloader')) {
                quickActions = [
                    { header: "📋 All Menu Download", title: "Semua Menu Download", description: "Lihat semua fitur download", id: ".allmenu" },
                    { header: "🎵 Audio Downloads", title: "Download Audio", description: "YouTube MP3, Spotify, dll", id: ".ytmp3" },
                    { header: "🎬 Video Downloads", title: "Download Video", description: "YouTube, TikTok, Instagram", id: ".ytmp4" },
                    { header: "📱 Social Media", title: "Media Sosial", description: "Instagram, TikTok, Facebook", id: ".ig" },
                    { header: "🎭 Platform Lainnya", title: "Platform Lain", description: "Twitter, Pinterest, dll", id: ".tt" }
                ];
            } else if (tags.includes('game')) {
                quickActions = [
                    { header: "📜 All Game Menu", title: "Semua Game", description: "Lihat semua game tersedia", id: ".allmenu" },
                    { header: "🧠 Asah Otak", title: "Game Asah Otak", description: "Pertanyaan brain teaser", id: ".asahotak" },
                    { header: "🏳️ Nyerah Asah Otak", title: "Nyerah Asah Otak", description: "Menyerah game asah otak", id: ".nyerahotak" },
                    { header: "💡 Hint Asah Otak", title: "Hint Asah Otak", description: "Petunjuk asah otak", id: ".hintotak" },
                    { header: "🤡 Cak Lontong", title: "Game Cak Lontong", description: "Pertanyaan lucu riddle", id: ".caklontong" },
                    { header: "🏳️ Nyerah Cak Lontong", title: "Nyerah Cak Lontong", description: "Menyerah game cak lontong", id: ".nyerahlontong" },
                    { header: "💡 Hint Cak Lontong", title: "Hint Cak Lontong", description: "Petunjuk cak lontong", id: ".hintlontong" },
                    { header: "🧮 CC-SD", title: "Cerdas Cermat SD", description: "Quiz cerdas cermat SD", id: ".cc-sd" },
                    { header: "🎓 Cerdas Cermat", title: "Game Cerdas Cermat", description: "Kuis cerdas cermat", id: ".cerdascermat" },
                    { header: "👨‍👩‍👧‍👦 Family 100", title: "Game Family 100", description: "Permainan keluarga", id: ".family100" },
                    { header: "🏛️ Kabupaten", title: "Tebak Kabupaten", description: "Tebak nama kabupaten", id: ".kabupaten" },
                    { header: "🎮 Karakter Free Fire", title: "Karakter FF", description: "Tebak karakter Free Fire", id: ".karakter-freefire" },
                    { header: "🔥 Karakter FF", title: "Character FF", description: "Tebak karakter Free Fire", id: ".karakterff" },
                    { header: "📝 Lengkapi Kalimat", title: "Game Lengkapi Kalimat", description: "Melengkapi kalimat", id: ".lengkapikalimat" },
                    { header: "🧮 Math Quiz", title: "Kuis Matematika", description: "Latihan matematika", id: ".maths" },
                    { header: "🤷 Siapakah Aku", title: "Game Siapakah Aku", description: "Tebak identitas tokoh", id: ".siapakahaku" },
                    { header: "📖 Surah", title: "Game Surah", description: "Tebak nama surah", id: ".surah" },
                    { header: "📜 Tebak Surah", title: "Tebak Surah", description: "Tebak ayat surah", id: ".tebaksurah" },
                    { header: "📚 Susun Kata", title: "Game Susun Kata", description: "Susun kata yang benar", id: ".susunkata" },
                    { header: "🏴 Tebak Bendera", title: "Game Bendera", description: "Tebak bendera negara", id: ".tebakbendera" },
                    { header: "🖼️ Tebak Gambar", title: "Game Tebak Gambar", description: "Tebak dari gambar", id: ".tebakgambar" },
                    { header: "🎮 Tebak Game", title: "Game Tebak Game", description: "Tebak nama game", id: ".tebakgame" },
                    { header: "🦸 Tebak Hero ML", title: "Hero Mobile Legends", description: "Tebak hero ML", id: ".tebakheroml" },
                    { header: "🐾 Tebak Hewan", title: "Game Tebak Hewan", description: "Tebak nama hewan", id: ".tebakhewan" },
                    { header: "🏌️ Tebak JKT48", title: "Member JKT48", description: "Tebak member JKT48", id: ".tebakjkt" },
                    { header: "💬 Tebak Kalimat", title: "Game Tebak Kalimat", description: "Tebak kalimat", id: ".tebakkalimat" },
                    { header: "🏳️ Tebak Kartun", title: "Game Tebak Kartun", description: "Tebak karakter kartun", id: ".tebakkartun" },
                    { header: "🎯 Tebak Kata", title: "Game Tebak Kata", description: "Permainan tebak kata", id: ".tebakkata" },
                    { header: "⚗️ Tebak Kimia", title: "Game Tebak Kimia", description: "Tebak unsur kimia", id: ".tebakkimia" },
                    { header: "🎵 Tebak Lagu", title: "Game Tebak Lagu", description: "Tebak judul lagu", id: ".tebaklagu" },
                    { header: "🎵 Tebak Lirik", title: "Game Tebak Lirik", description: "Tebak lirik lagu", id: ".tebaklirik" },
                    { header: "🏢 Tebak Logo", title: "Game Tebak Logo", description: "Tebak logo brand", id: ".tebaklogo" },
                    { header: "🎭 Tebak-tebakan", title: "Game Tebak-tebakan", description: "Permainan tebak-tebakan", id: ".tebaktebakan" },
                    { header: "🌈 Tebak Warna", title: "Game Tebak Warna", description: "Tebak nama warna", id: ".tebakwarna" },
                    { header: "🧩 Teka-teki", title: "Game Teka-teki", description: "Permainan teka-teki", id: ".tekateki" },
                    { header: "🏳️ Nyerah Teka-teki", title: "Nyerah Teka-teki", description: "Menyerah game teka-teki", id: ".nyerahteki" },
                    { header: "💡 Hint Teka-teki", title: "Hint Teka-teki", description: "Petunjuk teka-teki", id: ".hintteki" }
                ];
            }

            const caption = `${categoryHeader}

${filteredCommands}

╭─────────────────────╮
│      🔙 NAVIGASI      │
├─────────────────────┤
│ • \`.menu\` → Menu Utama  │
│ • \`.menu list\` → Kategori │ 
│ • \`.sc\` → Source Code    │
╰─────────────────────╯

${teksdx}`;

            // Interactive button navigation dengan nativeFlowInfo untuk semua kategori
            let buttons = [];
            let quickActionFlowInfo = null;
            
            if (tags.includes('downloader')) {
                quickActionFlowInfo = {
                    name: 'single_select',
                    paramsJson: JSON.stringify({
                        title: "📥 Kategori Download",
                        sections: [
                            {
                                title: `🗂️ Menu Download Lengkap`,
                                highlight_label: "All Menu",
                                rows: [
                                    { header: "📜 All Menu", title: "Semua Menu Download", description: "Lihat semua fitur download tersedia", id: ".allmenu" },
                                    { header: "📋 List Kategori", title: "Daftar Kategori", description: "Lihat semua kategori menu", id: ".menu list" }
                                ]
                            },
                            {
                                title: `🎵 Audio & Music`,
                                highlight_label: "Audio",
                                rows: [
                                    { header: "🎵 YouTube Audio", title: "Download MP3 YouTube", description: "Download audio dari YouTube", id: ".ytmp3" },
                                    { header: "🎶 Spotify", title: "Download Spotify", description: "Download musik Spotify", id: ".spotify" },
                                    { header: "🎼 SoundCloud", title: "Download SoundCloud", description: "Download dari SoundCloud", id: ".soundcloud" }
                                ]
                            },
                            {
                                title: `🎬 Video Platform`,
                                highlight_label: "Video",
                                rows: [
                                    { header: "🎬 YouTube Video", title: "Download MP4 YouTube", description: "Download video dari YouTube", id: ".ytmp4" },
                                    { header: "🎭 TikTok", title: "Download TikTok", description: "Video tanpa watermark", id: ".tt" },
                                    { header: "📘 Facebook", title: "Download Facebook", description: "Video & foto dari Facebook", id: ".fb" }
                                ]
                            },
                            {
                                title: `📱 Social Media`,
                                highlight_label: "Social",
                                rows: [
                                    { header: "📸 Instagram", title: "Download Instagram", description: "Foto, video, story IG", id: ".ig" },
                                    { header: "🐦 Twitter", title: "Download Twitter", description: "Video & foto dari Twitter", id: ".twitter" },
                                    { header: "📌 Pinterest", title: "Download Pinterest", description: "Gambar dari Pinterest", id: ".pinterest" }
                                ]
                            }
                        ]
                    })
                };
                buttons = [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    { buttonId: "dl_actions", buttonText: { displayText: "📥 Pilih Download" }, type: 4, nativeFlowInfo: quickActionFlowInfo }
                ];
            } else if (tags.includes('owner')) {
                quickActionFlowInfo = {
                    name: 'single_select',
                    paramsJson: JSON.stringify({
                        title: "👑 Owner Quick Actions",
                        sections: [
                            {
                                title: `🔧 Bot Management`,
                                highlight_label: "Admin Only",
                                rows: [
                                    { header: "🔄 Restart Bot", title: "Restart Bot", description: "Restart bot system", id: ".restart" },
                                    { header: "💾 Backup Data", title: "Backup Database", description: "Backup semua data bot", id: ".backup" },
                                    { header: "👑 Add Premium", title: "Add Premium User", description: "Tambah user premium", id: ".addprem" },
                                    { header: "📊 Bot Status", title: "Bot Statistics", description: "Lihat statistik bot", id: ".botstatus" },
                                    { header: "👥 List Users", title: "User Management", description: "Kelola semua user", id: ".listuser" }
                                ]
                            }
                        ]
                    })
                };
                buttons = [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    { buttonId: "owner_actions", buttonText: { displayText: "👑 Quick Actions" }, type: 4, nativeFlowInfo: quickActionFlowInfo }
                ];
            } else if (tags.includes('ai')) {
                quickActionFlowInfo = {
                    name: 'single_select',
                    paramsJson: JSON.stringify({
                        title: "🤖 AI Quick Actions",
                        sections: [
                            {
                                title: `💬 Chat AI Options`,
                                highlight_label: "Popular",
                                rows: [
                                    { header: "🤖 ChatGPT", title: "AI ChatGPT", description: "Chat dengan AI GPT terbaru", id: ".ai" },
                                    { header: "💎 Gemini AI", title: "Google Gemini", description: "AI dari Google", id: ".gemini" },
                                    { header: "🎨 AI Image", title: "Generate Gambar", description: "Buat gambar dengan AI", id: ".dalle" },
                                    { header: "💬 Character AI", title: "Roleplay AI", description: "Chat dengan karakter AI", id: ".c" }
                                ]
                            }
                        ]
                    })
                };
                buttons = [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    { buttonId: "ai_actions", buttonText: { displayText: "🤖 Quick AI" }, type: 4, nativeFlowInfo: quickActionFlowInfo }
                ];
            } else if (tags.includes('game')) {
                quickActionFlowInfo = {
                    name: 'single_select',
                    paramsJson: JSON.stringify({
                        title: "🎮 Game Quick Actions",
                        sections: [
                            {
                                title: `📜 Menu Game Lengkap`,
                                highlight_label: "All Games",
                                rows: [
                                    { header: "📜 All Menu Game", title: "Semua Game", description: "Lihat semua game tersedia", id: ".allmenu" },
                                    { header: "📋 List Kategori", title: "Daftar Kategori", description: "Lihat semua kategori menu", id: ".menu list" }
                                ]
                            },
                            {
                                title: `🕹️ Tebak-Tebakan Games`,
                                highlight_label: "Guess Games",
                                rows: [
                                    { header: "🎯 Tebak Kata", title: "Game Tebak Kata", description: "Permainan tebak kata", id: ".tebakkata" },
                                    { header: "🖼️ Tebak Gambar", title: "Game Tebak Gambar", description: "Tebak dari gambar", id: ".tebakgambar" },
                                    { header: "🏴 Tebak Bendera", title: "Game Bendera", description: "Tebak bendera negara", id: ".tebakbendera" },
                                    { header: "🎵 Tebak Lagu", title: "Game Tebak Lagu", description: "Tebak judul lagu", id: ".tebaklagu" },
                                    { header: "🏢 Tebak Logo", title: "Game Tebak Logo", description: "Tebak logo brand", id: ".tebaklogo" },
                                    { header: "🐾 Tebak Hewan", title: "Game Tebak Hewan", description: "Tebak nama hewan", id: ".tebakhewan" }
                                ]
                            },
                            {
                                title: `🧠 Quiz & Brain Games`,
                                highlight_label: "Educational",
                                rows: [
                                    { header: "🧮 Math Quiz", title: "Kuis Matematika", description: "Latihan matematika", id: ".maths" },
                                    { header: "⚗️ Tebak Kimia", title: "Game Tebak Kimia", description: "Tebak unsur kimia", id: ".tebakkimia" },
                                    { header: "🧠 Asah Otak", title: "Game Asah Otak", description: "Pertanyaan brain teaser", id: ".asahotak" },
                                    { header: "🤷 Siapakah Aku", title: "Game Siapakah Aku", description: "Tebak identitas tokoh", id: ".siapakahaku" },
                                    { header: "🤡 Cak Lontong", title: "Game Cak Lontong", description: "Pertanyaan lucu riddle", id: ".caklontong" },
                                    { header: "🏳️ Tebak Kartun", title: "Game Tebak Kartun", description: "Tebak karakter kartun", id: ".tebakkartun" },
                                    { header: "📚 Susun Kata", title: "Game Susun Kata", description: "Susun kata yang benar", id: ".susunkata" },
                                    { header: "🏢 Tebak Kabupaten", title: "Game Kabupaten", description: "Tebak nama kabupaten", id: ".kabupaten" },
                                    { header: "🎮 Tebak Game", title: "Game Tebak Game", description: "Tebak nama game", id: ".tebakgame" },
                                    { header: "🎆 Free Fire", title: "Karakter FF", description: "Tebak karakter Free Fire", id: ".karakterff" },
                                    { header: "🏆 Hero ML", title: "Hero Mobile Legends", description: "Tebak hero ML", id: ".tebakheroml" },
                                    { header: "🏌️ Tebak JKT48", title: "Member JKT48", description: "Tebak member JKT48", id: ".tebakjkt" },
                                    { header: "🎵 Tebak Lirik", title: "Game Tebak Lirik", description: "Tebak lirik lagu", id: ".tebaklirik" },
                                    { header: "🎨 Tebak Warna", title: "Game Tebak Warna", description: "Tebak nama warna", id: ".tebakwarna" },
                                    { header: "🤔 Teka Teki", title: "Game Teka Teki", description: "Teka-teki brain teaser", id: ".tekateki" },
                                    { header: "📝 Family 100", title: "Game Family 100", description: "Survey family feud", id: ".family100" },
                                    { header: "📖 Tebak Surah", title: "Game Tebak Surah", description: "Tebak nama surah", id: ".tebaksurah" },
                                    { header: "📝 Lengkapi Kalimat", title: "Lengkapi Kalimat", description: "Isi kata yang hilang", id: ".lengkapikalimat" }
                                ]
                            },
                            {
                                title: `🎲 More Games`,
                                highlight_label: "Extra",
                                rows: [
                                    { header: "🧮 CC-SD", title: "Cerdas Cermat SD", description: "Quiz cerdas cermat SD", id: ".cc-sd" },
                                    { header: "🎓 Cerdas Cermat", title: "Game Cerdas Cermat", description: "Kuis cerdas cermat", id: ".cerdascermat" },
                                    { header: "🎮 Karakter Free Fire", title: "Karakter FF", description: "Tebak karakter Free Fire", id: ".karakter-freefire" },
                                    { header: "📖 Surah", title: "Game Surah", description: "Tebak nama surah", id: ".surah" },
                                    { header: "💬 Tebak Kalimat", title: "Game Tebak Kalimat", description: "Tebak kalimat", id: ".tebakkalimat" },
                                    { header: "🎭 Tebak-tebakan", title: "Game Tebak-tebakan", description: "Permainan tebak-tebakan", id: ".tebaktebakan" }
                                ]
                            }
                        ]
                    })
                };
                buttons = [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    { buttonId: "game_actions", buttonText: { displayText: "🎮 Quick Games" }, type: 4, nativeFlowInfo: quickActionFlowInfo }
                ];
            } else if (tags.includes('tools')) {
                quickActionFlowInfo = {
                    name: 'single_select',
                    paramsJson: JSON.stringify({
                        title: "🛠️ Tools Quick Actions",
                        sections: [
                            {
                                title: `⚙️ Utility Tools`,
                                highlight_label: "Useful",
                                rows: [
                                    { header: "🔗 Short URL", title: "Shortener URL", description: "Perpendek link panjang", id: ".short" },
                                    { header: "🎨 Sticker", title: "Sticker Maker", description: "Buat stiker dari gambar", id: ".s" },
                                    { header: "📊 QR Code", title: "Generate QR", description: "Buat QR code", id: ".qr" },
                                    { header: "🌍 Translate", title: "Translator", description: "Terjemahkan teks", id: ".tr" }
                                ]
                            }
                        ]
                    })
                };
                buttons = [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    { buttonId: "tools_actions", buttonText: { displayText: "🛠️ Quick Tools" }, type: 4, nativeFlowInfo: quickActionFlowInfo }
                ];
            } else {
                // Default fallback untuk kategori lain
                buttons = [
                    { buttonId: ".menu", buttonText: { displayText: "🔙 MENU UTAMA" }, type: 1 },
                    { buttonId: ".menu list", buttonText: { displayText: "📚 KATEGORI" }, type: 1 }
                ];
            }
            
            // Tidak perlu push tombol kembali karena sudah ada di setiap condition

            // Send with consistent media (image) for all menus
            await conn.sendMessage(m.chat, {
                image: require('fs').readFileSync('./IMG_VID/img.jpg'),
                caption: caption,
                footer: `© ${config.name} • ${tagName} Menu`,
                buttons: buttons,
                contextInfo: {
                    mentionedJid: [...conn.parseMention(caption)],
                    isForwarded: true,
                    externalAdReply: {
                        mediaType: 1,
                        title: `🌸 ${tagName} MENU 🌸`,
                        body: `${config.name} - ${tagName} Commands`,
                        thumbnailUrl: config.menu.thumbnailUrl,
                        sourceUrl: config.link?.tt || "#",
                        renderLargerThumbnail: true,
                        showAdAttribution: true
                    },
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: config.saluran,
                        serverMessageId: 103,
                        newsletterName: config.name
                    }
                }
            }, { quoted: m });
        }
    }
};

// Styles function removed - using plain text for better compatibility

module.exports = rin;
