
const PRICE_PER_ITEM = 0.05; // ETH
const WALLET_ADDRESS = "0x3287a925ac90bAaA42f4AC89a08aE5CE9e30B960"; // Placeholder address

console.log("Mint Logic Loaded"); // Debugging

// FAQ Toggle Function
window.toggleFAQ = function (id) {
    const item = document.getElementById(id);
    const content = item.querySelector('[data-slot="accordion-content"]');
    const trigger = item.querySelector('[data-slot="accordion-trigger"]');
    const isClosed = item.getAttribute('data-state') === 'closed';

    // Toggle state
    item.setAttribute('data-state', isClosed ? 'open' : 'closed');
    trigger.setAttribute('data-state', isClosed ? 'open' : 'closed');
    trigger.setAttribute('aria-expanded', isClosed ? 'true' : 'false');
    content.setAttribute('data-state', isClosed ? 'open' : 'closed');
    content.hidden = !isClosed;
};

// Navigation and Highlighting
window.navigateToSection = function (id, element) {
    const section = document.getElementById(id);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }

    // Update active state in nav
    const navItems = document.querySelectorAll('nav div.font-body');
    navItems.forEach(item => {
        item.classList.remove('font-medium');
        item.classList.add('font-light');
    });

    // If we clicked a nav button directly
    if (element && element.tagName === 'BUTTON' && element.closest('nav')) {
        const div = element.querySelector('div.font-body');
        if (div) {
            div.classList.remove('font-light');
            div.classList.add('font-medium');
        }
    } else {
        // Find corresponding nav item based on ID
        let navText = "";
        if (id === 'mint') navText = "Home";
        else if (id === 'about') navText = "About";
        else if (id === 'mint-schedule') navText = "Schedule";
        else if (id === 'faq') navText = "FAQ";

        if (navText) {
            navItems.forEach(item => {
                if (item.textContent.trim() === navText) {
                    item.classList.remove('font-light');
                    item.classList.add('font-medium');
                }
            });
        }
    }
};

// Make the mint function global so it can be called from inline onclick
window.startMintProcess = async function () {
    console.log("startMintProcess called");

    let provider = window.ethereum;

    // Robust detection for MetaMask when multiple wallets are present
    if (typeof window.ethereum !== 'undefined' && window.ethereum.providers) {
        // If multiple providers are present, find the one that is specifically MetaMask
        provider = window.ethereum.providers.find(p => p.isMetaMask);
    }

    if (!provider || !provider.isMetaMask) {
        // If we still don't have a confirmed MetaMask provider, check if the main window.ethereum is it
        if (window.ethereum && window.ethereum.isMetaMask) {
            provider = window.ethereum;
        } else {
            alert('MetaMask not detected! Please ensure MetaMask is installed and active.');
            return;
        }
    }

    try {
        // Request account access using the specific provider
        const accounts = await provider.request({ method: 'eth_requestAccounts' });
        const account = accounts[0];

        if (!account) {
            alert('No account found. Please connect your wallet.');
            return;
        }

        const inputAmount = document.getElementById('mint-amount');
        if (!inputAmount) {
            console.error("Input amount element not found");
            return;
        }

        // Calculate value
        let currentAmount = parseInt(inputAmount.value);
        if (isNaN(currentAmount) || currentAmount < 1) currentAmount = 1;

        const totalEth = currentAmount * PRICE_PER_ITEM;

        // Convert to Wei (1 ETH = 10^18 Wei)
        const valueWei = BigInt(Math.round(totalEth * 1e18)).toString(16);

        const transactionParameters = {
            to: WALLET_ADDRESS,
            from: account,
            value: '0x' + valueWei,
        };

        // Send transaction
        await provider.request({
            method: 'eth_sendTransaction',
            params: [transactionParameters],
        });

        console.log('Transaction sent!');

    } catch (error) {
        console.error(error);
        if (error.code === 4001) {
            console.log('Transaction rejected by user.');
        } else {
            console.log('Transaction failed: ' + error.message);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    console.log("DOM Loaded in Mint Logic");
    const btnDecrement = document.getElementById('btn-decrement');
    const btnIncrement = document.getElementById('btn-increment');
    const inputAmount = document.getElementById('mint-amount');
    const priceDisplay = document.getElementById('total-price');

    const updateUI = () => {
        if (!inputAmount) return;

        let currentAmount = parseInt(inputAmount.value);
        if (isNaN(currentAmount) || currentAmount < 1) {
            currentAmount = 1;
        }

        // Update input value just in case
        inputAmount.value = currentAmount;

        // Disable decrement if 1
        if (btnDecrement) {
            btnDecrement.disabled = currentAmount <= 1;
            if (currentAmount <= 1) {
                btnDecrement.style.opacity = '0.3';
                btnDecrement.style.cursor = 'not-allowed';
            } else {
                btnDecrement.style.opacity = '1';
                btnDecrement.style.cursor = 'pointer';
            }
        }

        // Update price
        if (priceDisplay) {
            const totalPrice = (currentAmount * PRICE_PER_ITEM).toFixed(2);
            priceDisplay.textContent = `${totalPrice} ETH`;
        }
    };

    if (btnDecrement) {
        btnDecrement.addEventListener('click', () => {
            let currentAmount = parseInt(inputAmount.value);
            if (currentAmount > 1) {
                inputAmount.value = currentAmount - 1;
                updateUI();
            }
        });
    }

    if (btnIncrement) {
        btnIncrement.addEventListener('click', () => {
            let currentAmount = parseInt(inputAmount.value);
            inputAmount.value = currentAmount + 1;
            updateUI();
        });
    }

    if (inputAmount) {
        inputAmount.addEventListener('input', () => {
            updateUI();
        });
    }

    // Initial UI update
    updateUI();

    // 24-Hour Countdown Logic (Synchronized with Dec 20, 7:18 am JST)
    const timerDisplay = document.getElementById('mint-timer');
    if (timerDisplay) {
        // Target: Dec 20, 7:18 AM JST
        const targetDate = new Date("2025-12-20T07:18:00+09:00");
        const dayInSeconds = 24 * 60 * 60;

        const updateTimerDisplay = () => {
            const now = new Date();
            const diffMs = targetDate.getTime() - now.getTime();
            let totalSeconds = Math.floor(diffMs / 1000);

            // Cycle logic: restart from 24h when reaching 0
            let secondsInCycle = totalSeconds % dayInSeconds;
            if (secondsInCycle < 0) secondsInCycle += dayInSeconds;

            const h = Math.floor(secondsInCycle / 3600);
            const m = Math.floor((secondsInCycle % 3600) / 60);
            const s = Math.floor(secondsInCycle % 60);

            const display =
                "00:" +
                String(h).padStart(2, '0') + ":" +
                String(m).padStart(2, '0') + ":" +
                String(s).padStart(2, '0');

            timerDisplay.textContent = display;
        };

        setInterval(updateTimerDisplay, 1000);
        updateTimerDisplay(); // Initial call
    }
});
