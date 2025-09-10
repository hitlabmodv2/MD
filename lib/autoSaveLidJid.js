const fs = require('fs')
const path = require('path')

/**
 * Auto Save LID dan JID system
 * Menyimpan LID dan JID secara otomatis setiap kali bot digunakan
 */

class AutoSaveLidJid {
    constructor() {
        this.storageDir = path.join(process.cwd(), 'storage', 'contacts')
        this.init()
    }

    init() {
        // Buat direktori jika belum ada
        if (!fs.existsSync(this.storageDir)) {
            fs.mkdirSync(this.storageDir, { recursive: true })
        }
        
        // Buat file data jika belum ada
        this.contactsFile = path.join(this.storageDir, 'contacts_data.json')
        this.jidLidFile = path.join(this.storageDir, 'jid_lid_mapping.json')
        
        if (!fs.existsSync(this.contactsFile)) {
            fs.writeFileSync(this.contactsFile, JSON.stringify({}, null, 2))
        }
        
        if (!fs.existsSync(this.jidLidFile)) {
            fs.writeFileSync(this.jidLidFile, JSON.stringify({}, null, 2))
        }
    }

    /**
     * Save contact data (LID dan JID)
     * @param {string} jid - JID pengguna
     * @param {string} lid - LID pengguna  
     * @param {object} additionalData - Data tambahan
     */
    async saveContact(jid, lid, additionalData = {}) {
        try {
            // Load existing data
            const contactsData = this.loadContactsData()
            const jidLidMapping = this.loadJidLidMapping()
            
            const timestamp = new Date().toISOString()
            const phoneNumber = jid.replace(/@s\.whatsapp\.net|@lid/g, '')
            
            // Cek apakah ini kontak baru atau perlu update
            let isNewContact = false
            let needsUpdate = false
            
            // Simpan ke contacts_data.json
            if (!contactsData[phoneNumber]) {
                // Kontak baru
                contactsData[phoneNumber] = {
                    firstSeen: timestamp,
                    lastSeen: timestamp,
                    jid: jid,
                    lid: lid,
                    usageCount: 1,
                    ...additionalData
                }
                isNewContact = true
            } else {
                // Kontak sudah ada, cek apakah perlu update
                const lastSeen = new Date(contactsData[phoneNumber].lastSeen)
                const now = new Date()
                const timeDiff = now - lastSeen
                
                // Update hanya jika sudah lebih dari 5 menit atau ada perubahan LID
                if (timeDiff > 300000 || (lid && lid !== contactsData[phoneNumber].lid)) {
                    contactsData[phoneNumber].lastSeen = timestamp
                    contactsData[phoneNumber].usageCount = (contactsData[phoneNumber].usageCount || 0) + 1
                    if (lid && lid !== contactsData[phoneNumber].lid) {
                        contactsData[phoneNumber].lid = lid
                    }
                    // Update additional data
                    Object.assign(contactsData[phoneNumber], additionalData)
                    needsUpdate = true
                }
            }
            
            // Hanya simpan jika kontak baru atau perlu update
            if (isNewContact || needsUpdate) {
                // Simpan mapping JID ke LID
                if (jid && lid) {
                    jidLidMapping[jid] = lid
                    jidLidMapping[lid] = jid
                }
                
                // Write to files
                fs.writeFileSync(this.contactsFile, JSON.stringify(contactsData, null, 2))
                fs.writeFileSync(this.jidLidFile, JSON.stringify(jidLidMapping, null, 2))
                
                // Buat file individual untuk setiap kontak
                const individualFile = path.join(this.storageDir, `${phoneNumber}.json`)
                const individualData = {
                    phoneNumber,
                    jid,
                    lid,
                    timestamp,
                    history: contactsData[phoneNumber]
                }
                fs.writeFileSync(individualFile, JSON.stringify(individualData, null, 2))
                
                // Log hanya untuk kontak baru atau update penting
                if (isNewContact) {
                    console.log(`[AUTO-SAVE] Kontak baru tersimpan: ${phoneNumber}`)
                } else if (needsUpdate) {
                    console.log(`[AUTO-SAVE] Update kontak: ${phoneNumber}`)
                }
            }
            
            return true
            
        } catch (error) {
            console.error('[AUTO-SAVE ERROR]', error)
            return false
        }
    }

    /**
     * Auto-detect dan save dari message object
     * @param {object} m - Message object dari WhatsApp
     * @param {object} conn - Connection object
     */
    async autoSaveFromMessage(m, conn) {
        try {
            const senderJid = m.sender
            let senderLid = null
            
            // Coba dapatkan LID dari JID menggunakan fungsi yang sudah ada
            if (conn && typeof global.getLidFromJid === 'function') {
                try {
                    senderLid = await global.getLidFromJid(senderJid, conn)
                    // Jika LID sama dengan JID, berarti tidak ada LID khusus
                    if (senderLid === senderJid) {
                        senderLid = null
                    }
                } catch (e) {
                    // Silent fail jika getLidFromJid error
                }
            }
            
            // Jika sudah LID format, extract nomor
            if (senderJid.includes('@lid')) {
                senderLid = senderJid
            }
            
            // Data tambahan dari message
            const additionalData = {
                isGroup: m.isGroup,
                chatType: m.isGroup ? 'group' : 'private',
                messageType: m.mtype || 'unknown'
            }
            
            // Jika ada grup, simpan info grup juga
            if (m.isGroup && m.chat) {
                additionalData.lastGroupChat = m.chat
            }
            
            await this.saveContact(senderJid, senderLid, additionalData)
            
        } catch (error) {
            console.error('[AUTO-SAVE MESSAGE ERROR]', error)
        }
    }

    /**
     * Load contacts data
     */
    loadContactsData() {
        try {
            const data = fs.readFileSync(this.contactsFile, 'utf8')
            return JSON.parse(data)
        } catch {
            return {}
        }
    }

    /**
     * Load JID-LID mapping
     */
    loadJidLidMapping() {
        try {
            const data = fs.readFileSync(this.jidLidFile, 'utf8')
            return JSON.parse(data)
        } catch {
            return {}
        }
    }

    /**
     * Get LID from JID
     */
    getLidFromJid(jid) {
        const mapping = this.loadJidLidMapping()
        return mapping[jid] || null
    }

    /**
     * Get JID from LID  
     */
    getJidFromLid(lid) {
        const mapping = this.loadJidLidMapping()
        return mapping[lid] || null
    }

    /**
     * Get contact info by phone number
     */
    getContactInfo(phoneNumber) {
        const contacts = this.loadContactsData()
        return contacts[phoneNumber] || null
    }

    /**
     * Get statistics
     */
    getStats() {
        const contacts = this.loadContactsData()
        const mapping = this.loadJidLidMapping()
        
        return {
            totalContacts: Object.keys(contacts).length,
            totalMappings: Object.keys(mapping).length / 2, // Dibagi 2 karena bidirectional
            storageDir: this.storageDir
        }
    }
}

module.exports = AutoSaveLidJid