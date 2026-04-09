/**
 * QRIS Library - Complete EMVCo Implementation
 * Mendukung parsing, validasi, dan konversi QRIS statis ke dinamis
 * Kompatibel dengan semua QRIS reader (DANA, GoPay, OVO, dll)
 */

export const QRIS_LIB = {
    /**
     * Parse QRIS string menjadi object tags
     */
    parse: function(qris: string) {
        let tags: Record<string, string> = {};
        let i = 0;
        
        if (!qris || typeof qris !== 'string') return tags;
        
        while (i < qris.length) {
            let tag = qris.substr(i, 2);
            let lenStr = qris.substr(i + 2, 2);
            let len = parseInt(lenStr);
            
            if (isNaN(len) || len < 0) break;
            
            let val = qris.substr(i + 4, len);
            
            // Skip CRC tag (63) as it will be recalculated
            if (tag !== "63") {
                tags[tag] = val;
            }
            i += 4 + len;
        }
        return tags;
    },

    /**
     * Reconstruct QRIS dari tags dan hitung CRC
     */
    reconstruct: function(tags: Record<string, string>) {
        // Sort keys numerically to comply with EMVCo strict order
        let keys = Object.keys(tags).sort();
        let payload = "";
        
        for (let k of keys) {
            let v = tags[k];
            let l = v.length.toString().padStart(2, '0');
            payload += k + l + v;
        }

        // Add Tag 63 (CRC) placeholder
        payload += "6304";
        
        // Calculate CRC16 CCITT
        let crc = this.crc16(payload);
        return payload + crc;
    },

    /**
     * CRC16-CCITT calculation (Polynomial: 0x1021, Initial: 0xFFFF)
     */
    crc16: function(str: string) {
        let crc = 0xFFFF;
        for (let i = 0; i < str.length; i++) {
            let byte = str.charCodeAt(i);
            crc ^= (byte << 8);
            for (let j = 0; j < 8; j++) {
                if (crc & 0x8000) {
                    crc = (crc << 1) ^ 0x1021;
                } else {
                    crc = (crc << 1);
                }
                crc &= 0xFFFF;
            }
        }
        return crc.toString(16).toUpperCase().padStart(4, '0');
    },

    /**
     * Convert static QRIS to dynamic dengan nominal
     */
    convertToDynamic: function(qrisAsli: string, nominal: number | string) {
        if (!qrisAsli || !nominal) return qrisAsli;
        
        try {
            // 1. Clean nominal to only digits
            let cleanNominal = nominal.toString().replace(/[^0-9]/g, '');
            if (!cleanNominal || cleanNominal === '0') return qrisAsli;

            // 2. Parse existing QRIS into an object
            let tags = this.parse(qrisAsli);

            // 3. Transform Static to Dynamic
            // Tag 01: Initiation Method (11 = Static, 12 = Dynamic)
            tags['01'] = '12';

            // 4. Inject Transaction Amount (Tag 54)
            tags['54'] = cleanNominal;

            // 5. Ensure Currency Code (Tag 53) is IDR (360)
            tags['53'] = '360';

            // 6. Reconstruct and Calculate CRC
            return this.reconstruct(tags);
        } catch (e) {
            console.error("QRIS Conversion Error:", e);
            return qrisAsli;
        }
    },

    /**
     * Validate QRIS format
     */
    validate: function(qris: string) {
        if (!qris || typeof qris !== 'string') return false;
        if (qris.length < 26) return false;
        
        try {
            let tags = this.parse(qris);
            return Object.keys(tags).length > 0;
        } catch (e) {
            return false;
        }
    }
};
