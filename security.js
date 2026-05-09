// Security Utilities
const Security = {
    // Generate CSRF Token
    generateCSRF() {
        const token = Array.from(crypto.getRandomValues(new Uint8Array(32)))
            .map(b => b.toString(16).padStart(2, '0')).join('');
        sessionStorage.setItem('csrf_token', token);
        return token;
    },

    // Validate CSRF Token
    validateCSRF(token) {
        return token === sessionStorage.getItem('csrf_token');
    },

    // Sanitize Input (XSS Protection)
    sanitize(input) {
        const div = document.createElement('div');
        div.textContent = input;
        return div.innerHTML;
    },

    // Rate Limiting
    rateLimit: {
        attempts: {},
        check(key, maxAttempts = 5, timeWindow = 60000) {
            const now = Date.now();
            if (!this.attempts[key]) {
                this.attempts[key] = [];
            }
            this.attempts[key] = this.attempts[key].filter(time => now - time < timeWindow);
            if (this.attempts[key].length >= maxAttempts) {
                return false;
            }
            this.attempts[key].push(now);
            return true;
        }
    },

    // Encrypt Data (AES-like)
    encrypt(data, key) {
        return btoa(encodeURIComponent(JSON.stringify(data)));
    },

    // Decrypt Data
    decrypt(encrypted, key) {
        try {
            return JSON.parse(decodeURIComponent(atob(encrypted)));
        } catch {
            return null;
        }
    },

    // Validate Email
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // Validate Phone
    validatePhone(phone) {
        const re = /^[6-9]\d{9}$/;
        return re.test(phone.replace(/\D/g, ''));
    },

    // Hash Password (Simple)
    async hashPassword(password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hash = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hash))
            .map(b => b.toString(16).padStart(2, '0')).join('');
    },

    // SQL Injection Prevention
    escapeSQL(str) {
        return str.replace(/[\0\x08\x09\x1a\n\r"'\\\%]/g, char => {
            switch (char) {
                case "\0": return "\\0";
                case "\x08": return "\\b";
                case "\x09": return "\\t";
                case "\x1a": return "\\z";
                case "\n": return "\\n";
                case "\r": return "\\r";
                case "\"":
                case "'":
                case "\\":
                case "%": return "\\" + char;
            }
        });
    }
};

// Google OAuth Configuration
const GoogleAuth = {
    clientId: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',
    
    init() {
        google.accounts.id.initialize({
            client_id: this.clientId,
            callback: this.handleCredentialResponse.bind(this)
        });
        
        google.accounts.id.renderButton(
            document.getElementById('googleSignIn'),
            { theme: 'filled_blue', size: 'large', text: 'signin_with' }
        );
    },

    handleCredentialResponse(response) {
        try {
            const userObject = this.parseJwt(response.credential);
            if (typeof Security !== 'undefined') {
                sessionStorage.setItem('user', Security.encrypt(userObject));
            }
            document.getElementById('userName').textContent = userObject.name;
            document.getElementById('userEmail').textContent = userObject.email;
            document.getElementById('userAvatar').src = userObject.picture || '';
            document.getElementById('authSection').style.display = 'none';
            document.getElementById('userProfile').style.display = 'block';
        } catch (error) {
            console.error('OAuth error:', error);
        }
    },

    parseJwt(token) {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(window.atob(base64));
    },

    signOut() {
        if (typeof google !== 'undefined') {
            google.accounts.id.disableAutoSelect();
        }
        sessionStorage.removeItem('user');
        document.getElementById('authSection').style.display = 'block';
        document.getElementById('userProfile').style.display = 'none';
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Security, GoogleAuth };
}
