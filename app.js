let basePrice = 0;

// Initialize Security
window.addEventListener('DOMContentLoaded', () => {
    // Generate CSRF Token
    if (typeof Security !== 'undefined') {
        const csrfToken = Security.generateCSRF();
        const csrfInput = document.getElementById('csrfToken');
        if (csrfInput) csrfInput.value = csrfToken;
    }
    
    // Initialize Google OAuth when available
    setTimeout(() => {
        if (typeof google !== 'undefined' && typeof GoogleAuth !== 'undefined') {
            GoogleAuth.init();
        }
    }, 1000);
    
    // Prevent right-click on images (optional security)
    document.addEventListener('contextmenu', e => {
        if (e.target.tagName === 'IMG') {
            e.preventDefault();
        }
    });
});

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    window.scrollTo(0, 0);
    
    // Track page view
    if (typeof gtag !== 'undefined') {
        gtag('event', 'page_view', { page_path: '/' + pageId });
    }
}

function toggleTheme() {
    document.body.classList.toggle('dark');
    document.body.classList.toggle('light');
}

function selectPackage(price) {
    basePrice = price;
    calculateTotal();
    showPage('pricing');
    setTimeout(() => {
        document.querySelector('#totalPrice').scrollIntoView({ behavior: 'smooth' });
    }, 300);
}

function calculateTotal() {
    let total = basePrice;
    document.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
        total += parseInt(cb.dataset.price);
    });
    document.getElementById('totalPrice').textContent = `₹${total.toLocaleString('en-IN')}`;
}

function submitBooking(e) {
    e.preventDefault();
    
    // Rate Limiting Check
    if (typeof Security !== 'undefined' && !Security.rateLimit.check('booking', 3, 300000)) {
        alert('⚠️ Too many booking attempts. Please try again in 5 minutes.');
        return;
    }
    
    // Get form data
    const name = document.getElementById('bookingName').value;
    const email = document.getElementById('bookingEmail').value;
    const phone = document.getElementById('bookingPhone').value;
    const csrf = document.getElementById('csrfToken').value;
    
    // Validate CSRF
    if (typeof Security !== 'undefined' && !Security.validateCSRF(csrf)) {
        alert('⚠️ Security validation failed. Please refresh and try again.');
        return;
    }
    
    // Validate Email
    if (typeof Security !== 'undefined' && !Security.validateEmail(email)) {
        alert('⚠️ Please enter a valid email address.');
        return;
    }
    
    // Validate Phone
    if (typeof Security !== 'undefined' && !Security.validatePhone(phone)) {
        alert('⚠️ Please enter a valid 10-digit mobile number.');
        return;
    }
    
    // Sanitize inputs
    const sanitizedData = {
        name: typeof Security !== 'undefined' ? Security.sanitize(name) : name,
        email: typeof Security !== 'undefined' ? Security.sanitize(email) : email,
        phone: typeof Security !== 'undefined' ? Security.sanitize(phone) : phone,
        event: typeof Security !== 'undefined' ? Security.sanitize(document.getElementById('bookingEvent').value) : document.getElementById('bookingEvent').value,
        date: document.getElementById('bookingDate').value,
        details: typeof Security !== 'undefined' ? Security.sanitize(document.getElementById('bookingDetails').value) : document.getElementById('bookingDetails').value
    };
    
    // Track conversion
    if (typeof gtag !== 'undefined') {
        gtag('event', 'booking_submitted', {
            event_category: 'engagement',
            event_label: sanitizedData.event
        });
    }
    
    // Simulate sending to server
    console.log('Booking data:', sanitizedData);
    
    alert('✅ Booking request submitted securely! We will contact you shortly.');
    e.target.reset();
    
    // Generate new CSRF token
    if (typeof Security !== 'undefined') {
        document.getElementById('csrfToken').value = Security.generateCSRF();
    }
}

// Gallery Filter
function filterGallery(category) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    document.querySelectorAll('.gallery-item').forEach(item => {
        if (category === 'all' || item.dataset.category === category) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

// Video Filter
function filterVideos(category) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    document.querySelectorAll('.video-card').forEach(item => {
        if (category === 'all' || item.dataset.category === category) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

// Booking History Filter
function filterHistory(status) {
    const bookings = document.querySelectorAll('.booking-card');
    
    bookings.forEach(booking => {
        if (status === 'all') {
            booking.style.display = 'block';
        } else if (status === 'pending' && booking.classList.contains('pending')) {
            booking.style.display = 'block';
        } else if (status === 'completed' && booking.classList.contains('completed')) {
            booking.style.display = 'block';
        } else {
            booking.style.display = 'none';
        }
    });
}

// Payment Method Selection
function selectPaymentMethod(method) {
    // Hide all payment forms
    document.querySelectorAll('.payment-form').forEach(form => form.style.display = 'none');
    
    // Remove selected class from all methods
    document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('selected'));
    
    // Show selected payment form
    const formMap = {
        'card': 'cardPayment',
        'upi': 'upiPayment',
        'netbanking': 'netbankingPayment',
        'wallet': 'walletPayment'
    };
    
    document.getElementById(formMap[method]).style.display = 'block';
    event.target.closest('.payment-method').classList.add('selected');
    
    // Scroll to form
    setTimeout(() => {
        document.getElementById(formMap[method]).scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
}

// Process Payment
function processPayment(e, method) {
    e.preventDefault();
    
    // Rate limiting
    if (typeof Security !== 'undefined' && !Security.rateLimit.check('payment', 3, 600000)) {
        showPaymentError('Too many payment attempts. Please try again in 10 minutes.');
        return;
    }
    
    // Get payment data based on method
    let paymentData = { method };
    let isValid = true;
    
    if (method === 'card') {
        const cardNumber = document.getElementById('cardNumber').value.replace(/\s/g, '');
        const cardName = document.getElementById('cardName').value;
        const cardExpiry = document.getElementById('cardExpiry').value;
        const cardCVV = document.getElementById('cardCVV').value;
        const amount = document.getElementById('cardAmount').value;
        
        // Validate card number (Luhn algorithm)
        if (!validateCardNumber(cardNumber)) {
            showPaymentError('Invalid card number. Please check and try again.');
            return;
        }
        
        // Validate expiry date
        if (!validateExpiryDate(cardExpiry)) {
            showPaymentError('Card has expired or invalid expiry date.');
            return;
        }
        
        // Validate CVV
        if (cardCVV.length !== 3) {
            showPaymentError('Invalid CVV. Please enter 3 digits.');
            return;
        }
        
        // Validate amount
        if (parseInt(amount) < 1000) {
            showPaymentError('Minimum payment amount is ₹1,000.');
            return;
        }
        
        paymentData = {
            method,
            cardNumber: '****' + cardNumber.slice(-4),
            cardName: typeof Security !== 'undefined' ? Security.sanitize(cardName) : cardName,
            amount: parseInt(amount)
        };
    } else if (method === 'upi') {
        const upiId = document.getElementById('upiId').value;
        const amount = document.getElementById('upiAmount').value;
        
        // Validate UPI ID format
        if (!validateUPIId(upiId)) {
            showPaymentError('Invalid UPI ID format. Example: yourname@upi');
            return;
        }
        
        if (parseInt(amount) < 1000) {
            showPaymentError('Minimum payment amount is ₹1,000.');
            return;
        }
        
        paymentData = {
            method,
            upiId: typeof Security !== 'undefined' ? Security.sanitize(upiId) : upiId,
            amount: parseInt(amount)
        };
    } else if (method === 'netbanking') {
        const bank = document.getElementById('bankName').value;
        const amount = document.getElementById('netbankingAmount').value;
        
        if (!bank) {
            showPaymentError('Please select your bank.');
            return;
        }
        
        if (parseInt(amount) < 1000) {
            showPaymentError('Minimum payment amount is ₹1,000.');
            return;
        }
        
        paymentData = {
            method,
            bank: typeof Security !== 'undefined' ? Security.sanitize(bank) : bank,
            amount: parseInt(amount)
        };
    } else if (method === 'wallet') {
        const wallet = document.getElementById('walletName').value;
        const mobile = document.getElementById('walletMobile').value;
        const amount = document.getElementById('walletAmount').value;
        
        if (!wallet) {
            showPaymentError('Please select your wallet.');
            return;
        }
        
        if (typeof Security !== 'undefined' && !Security.validatePhone(mobile)) {
            showPaymentError('Invalid mobile number. Please enter 10 digits.');
            return;
        }
        
        if (parseInt(amount) < 1000) {
            showPaymentError('Minimum payment amount is ₹1,000.');
            return;
        }
        
        paymentData = {
            method,
            wallet: typeof Security !== 'undefined' ? Security.sanitize(wallet) : wallet,
            mobile: typeof Security !== 'undefined' ? Security.sanitize(mobile) : mobile,
            amount: parseInt(amount)
        };
    }
    
    // Track payment attempt
    if (typeof gtag !== 'undefined') {
        gtag('event', 'payment_initiated', {
            event_category: 'payment',
            event_label: method,
            value: paymentData.amount
        });
    }
    
    // Show processing state
    const btn = e.target.querySelector('button[type="submit"]') || e.target;
    const originalText = btn.textContent;
    btn.textContent = '⏳ Processing Payment...';
    btn.disabled = true;
    
    // Simulate realistic payment processing
    setTimeout(() => {
        // Simulate random success/failure (90% success rate for demo)
        const isSuccess = Math.random() > 0.1;
        
        if (isSuccess) {
            // Generate transaction ID
            const txnId = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
            
            // Show success message
            showPaymentSuccess(txnId, paymentData.amount, method);
            
            // Track successful payment
            if (typeof gtag !== 'undefined') {
                gtag('event', 'purchase', {
                    transaction_id: txnId,
                    value: paymentData.amount,
                    currency: 'INR'
                });
            }
            
            // Reset form
            e.target.reset();
            
            // Redirect to home after 3 seconds
            setTimeout(() => {
                showPage('home');
                // Hide all payment forms
                document.querySelectorAll('.payment-form').forEach(form => form.style.display = 'none');
                document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('selected'));
            }, 3000);
        } else {
            // Show failure message
            showPaymentError('Payment failed. Please try again or use a different payment method.');
        }
        
        btn.textContent = originalText;
        btn.disabled = false;
    }, 2500);
}

// Validate Card Number (Luhn Algorithm)
function validateCardNumber(cardNumber) {
    if (!/^[0-9]{13,19}$/.test(cardNumber)) return false;
    
    let sum = 0;
    let isEven = false;
    
    for (let i = cardNumber.length - 1; i >= 0; i--) {
        let digit = parseInt(cardNumber[i]);
        
        if (isEven) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        
        sum += digit;
        isEven = !isEven;
    }
    
    return sum % 10 === 0;
}

// Validate Expiry Date
function validateExpiryDate(expiry) {
    if (!/^[0-9]{2}\/[0-9]{2}$/.test(expiry)) return false;
    
    const [month, year] = expiry.split('/').map(num => parseInt(num));
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100;
    const currentMonth = currentDate.getMonth() + 1;
    
    if (month < 1 || month > 12) return false;
    if (year < currentYear) return false;
    if (year === currentYear && month < currentMonth) return false;
    
    return true;
}

// Validate UPI ID
function validateUPIId(upiId) {
    return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(upiId);
}

// Show Payment Success
function showPaymentSuccess(txnId, amount, method) {
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 10000;';
    
    modal.innerHTML = `
        <div class="glass" style="padding: 40px; max-width: 500px; text-align: center; animation: fadeIn 0.5s;">
            <div style="font-size: 60px; margin-bottom: 20px;">✅</div>
            <h2 style="color: #4caf50; margin-bottom: 20px;">Payment Successful!</h2>
            <p style="margin: 15px 0;"><strong>Transaction ID:</strong> ${txnId}</p>
            <p style="margin: 15px 0;"><strong>Amount Paid:</strong> ₹${amount.toLocaleString('en-IN')}</p>
            <p style="margin: 15px 0;"><strong>Payment Method:</strong> ${method.toUpperCase()}</p>
            <p style="margin: 20px 0; opacity: 0.8;">Thank you for your payment! A confirmation email has been sent to your registered email address.</p>
            <button class="btn" onclick="this.parentElement.parentElement.remove()" style="margin-top: 20px;">Close</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Show Payment Error
function showPaymentError(message) {
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 10000;';
    
    modal.innerHTML = `
        <div class="glass" style="padding: 40px; max-width: 500px; text-align: center; animation: fadeIn 0.5s;">
            <div style="font-size: 60px; margin-bottom: 20px;">⚠️</div>
            <h2 style="color: #ff9800; margin-bottom: 20px;">Payment Error</h2>
            <p style="margin: 20px 0;">${message}</p>
            <button class="btn" onclick="this.parentElement.parentElement.remove()" style="margin-top: 20px;">Try Again</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Format card number input
if (document.getElementById('cardNumber')) {
    document.getElementById('cardNumber').addEventListener('input', function(e) {
        let value = e.target.value.replace(/\s/g, '');
        let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
        e.target.value = formattedValue;
    });
}

// Format expiry date
if (document.getElementById('cardExpiry')) {
    document.getElementById('cardExpiry').addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        if (value.length >= 2) {
            value = value.slice(0, 2) + '/' + value.slice(2, 4);
        }
        e.target.value = value;
    });
}

// Animated Counter
function animateCounter() {
    document.querySelectorAll('.stat-number').forEach(counter => {
        const target = parseInt(counter.dataset.count);
        const duration = 2000;
        const step = target / (duration / 16);
        let current = 0;
        
        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                counter.textContent = target.toLocaleString();
                clearInterval(timer);
            } else {
                counter.textContent = Math.floor(current).toLocaleString();
            }
        }, 16);
    });
}

// Loader
window.addEventListener('load', () => {
    setTimeout(() => {
        document.getElementById('loader').classList.add('hidden');
        animateCounter();
    }, 1000);
});

// PWA Install
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
}

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
});

// Security: Detect DevTools (optional)
let devtoolsOpen = false;
const detectDevTools = () => {
    const threshold = 160;
    if (window.outerWidth - window.innerWidth > threshold || 
        window.outerHeight - window.innerHeight > threshold) {
        if (!devtoolsOpen) {
            devtoolsOpen = true;
            console.log('🔒 Security Notice: Developer tools detected');
        }
    }
};
setInterval(detectDevTools, 1000);
