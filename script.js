
/* ==================================
   1. SELECT HTML ELEMENTS
================================== */

const transactionForm = document.getElementById("transactionForm");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalIncomeElement = document.getElementById("totalIncome");
const totalExpenseElement = document.getElementById("totalExpense");
const totalBalanceElement = document.getElementById("totalBalance");

const transactionList = document.getElementById("transactionList");
const errorMessage = document.getElementById("errorMessage");

const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");

const submitBtn = document.getElementById("submitBtn");
const formTitle = document.getElementById("formTitle");
const editIdInput = document.getElementById("editId");
const cancelEditBtn = document.getElementById("cancelEdit");

const transactionCount = document.getElementById("transactionCount");
const categoryChart = document.getElementById("categoryChart");

const themeToggle = document.getElementById("themeToggle");
const exportBtn = document.getElementById("exportBtn");

const targetCurrency = document.getElementById("targetCurrency");
const convertBtn = document.getElementById("convertBtn");
const conversionResult = document.getElementById("conversionResult");


/* ==================================
   2. INITIALIZE APPLICATION
================================== */

let transactions = [];

try {

    const savedTransactions = JSON.parse(
        localStorage.getItem("transactions")
    );

    transactions = Array.isArray(savedTransactions)
        ? savedTransactions.filter(transaction =>
            transaction &&
            typeof transaction.id === "string" &&
            typeof transaction.description === "string" &&
            Number.isFinite(transaction.amount) &&
            transaction.amount > 0 &&
            ["income", "expense"].includes(transaction.type) &&
            typeof transaction.category === "string" &&
            typeof transaction.date === "string"
        )
        : [];

} catch (error) {

    console.error("Unable to load transactions:", error);

    transactions = [];

}


// Set today's date.

dateInput.value = getTodayDate();

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });


// Store the last fetched currency rate.

let lastConversion = null;


// Render the dashboard.

renderDashboard();


/* ==================================
   3. UTILITY FUNCTIONS
================================== */

// Get today's date in YYYY-MM-DD format.

function getTodayDate() {

    const today = new Date();

    const offset = today.getTimezoneOffset();

    return new Date(today.getTime() - offset * 60000)
        .toISOString()
        .split("T")[0];

}


// Format amounts as Indian Rupees.

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);

}


// Save transactions in LocalStorage.

function saveTransactions() {

    try {

        localStorage.setItem(
            "transactions",
            JSON.stringify(transactions)
        );

    } catch (error) {

        console.error("Unable to save transactions:", error);

        alert("Unable to save data in browser storage.");

    }

}


// Calculate current balance.

function getCurrentBalance() {

    const totalIncome = transactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) =>
            total + transaction.amount, 0);

    const totalExpense = transactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) =>
            total + transaction.amount, 0);

    return totalIncome - totalExpense;

}


/* ==================================
   4. ADD OR UPDATE TRANSACTION
================================== */

transactionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();

    const amount = Number(amountInput.value);

    const type = typeInput.value;

    const category = categoryInput.value;

    const date = dateInput.value;


    // Validate all fields.

    if (
        !description ||
        !amountInput.value.trim() ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !type ||
        !category ||
        !date
    ) {

        errorMessage.textContent =
            "Please fill in all fields correctly. Amount must be positive.";

        return;

    }


    // Validate date.

    const selectedDate = new Date(date + "T00:00:00");

    const today = new Date(getTodayDate() + "T00:00:00");

    if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate > today
    ) {

        errorMessage.textContent =
            "Please enter a valid date that is not in the future.";

        return;

    }


    errorMessage.textContent = "";


    const existingId = editIdInput.value;


    if (existingId) {

        // Update existing transaction.

        transactions = transactions.map(transaction => {

            if (transaction.id === existingId) {

                return {
                    ...transaction,
                    description,
                    amount,
                    type,
                    category,
                    date
                };

            }

            return transaction;

        });

    } else {

        // Add new transaction.

        const newTransaction = {

            id: crypto.randomUUID(),

            description,

            amount,

            type,

            category,

            date

        };

        transactions.push(newTransaction);

    }


    saveTransactions();

    resetForm();

    renderDashboard();

});


/* ==================================
   5. RESET FORM
================================== */

function resetForm() {

    transactionForm.reset();

    editIdInput.value = "";

    formTitle.textContent = "Add Transaction";

    submitBtn.textContent = "+ Add Transaction";

    cancelEditBtn.classList.add("hidden");

    dateInput.value = getTodayDate();

    errorMessage.textContent = "";

}


/* ==================================
   6. DISPLAY TRANSACTIONS
================================== */

function renderTransactions() {

    const searchTerm = searchInput.value.toLowerCase().trim();

    const selectedType = filterType.value;


    // Search and filter transactions.

    const filteredTransactions = transactions
        .filter(transaction => {

            const matchesSearch =
                transaction.description.toLowerCase().includes(searchTerm) ||
                transaction.category.toLowerCase().includes(searchTerm);

            const matchesType =
                selectedType === "all" ||
                transaction.type === selectedType;

            return matchesSearch && matchesType;

        })
        .sort((a, b) =>
            b.date.localeCompare(a.date)
        );


    transactionList.innerHTML = "";


    transactionCount.textContent =
        `${filteredTransactions.length} records`;


    // Display empty state.

    if (filteredTransactions.length === 0) {

        const emptyState = document.createElement("div");

        emptyState.className = "empty-state";

        const icon = document.createElement("div");
        icon.className = "empty-icon";
        icon.textContent = "₹";

        const heading = document.createElement("h3");
        heading.textContent = "No transactions found";

        const message = document.createElement("p");
        message.textContent =
            "Add a transaction or change your search filters.";

        emptyState.append(icon, heading, message);

        transactionList.appendChild(emptyState);

        return;

    }


    // Create transaction cards.

    filteredTransactions.forEach(transaction => {

        const isIncome = transaction.type === "income";

        const item = document.createElement("div");

        item.className = "transaction-item";


        // Transaction icon.

        const iconElement = document.createElement("div");

        iconElement.className =
            `transaction-icon ${isIncome ? "income-icon" : "expense-icon"}`;

        iconElement.textContent = isIncome ? "↗" : "↘";


        // Transaction details.

        const details = document.createElement("div");

        details.className = "transaction-details";

        const title = document.createElement("h3");

        title.textContent = transaction.description;

        const formattedDate = new Date(
            transaction.date + "T00:00:00"
        ).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

        const metadata = document.createElement("p");

        metadata.textContent =
            `${transaction.category} • ${formattedDate}`;

        details.append(title, metadata);


        // Amount and actions.

        const right = document.createElement("div");

        right.className = "transaction-right";

        const amountElement = document.createElement("div");

        amountElement.className =
            `transaction-amount ${isIncome ? "income-text" : "expense-text"}`;

        amountElement.textContent =
            `${isIncome ? "+" : "-"}${formatCurrency(transaction.amount)}`;


        const actions = document.createElement("div");

        actions.className = "transaction-actions";


        // Edit button.

        const editButton = document.createElement("button");

        editButton.className = "action-btn";

        editButton.textContent = "Edit";

        editButton.type = "button";

        editButton.setAttribute(
            "aria-label",
            `Edit ${transaction.description}`
        );

        editButton.addEventListener("click", () => {

            editTransaction(transaction.id);

        });


        // Delete button.

        const deleteButton = document.createElement("button");

        deleteButton.className = "action-btn delete-btn";

        deleteButton.textContent = "Delete";

        deleteButton.type = "button";

        deleteButton.setAttribute(
            "aria-label",
            `Delete ${transaction.description}`
        );

        deleteButton.addEventListener("click", () => {

            deleteTransaction(transaction.id);

        });


        actions.append(editButton, deleteButton);

        right.append(amountElement, actions);

        item.append(iconElement, details, right);

        transactionList.appendChild(item);

    });

}


/* ==================================
   7. CALCULATE SUMMARY
================================== */

function calculateSummary() {

    // Calculate income.

    const totalIncome = transactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => {

            return total + transaction.amount;

        }, 0);


    // Calculate expenses.

    const totalExpense = transactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => {

            return total + transaction.amount;

        }, 0);


    // Calculate balance.

    const balance = totalIncome - totalExpense;


    // Update summary cards.

    totalIncomeElement.textContent =
        formatCurrency(totalIncome);

    totalExpenseElement.textContent =
        formatCurrency(totalExpense);

    totalBalanceElement.textContent =
        formatCurrency(balance);

}


/* ==================================
   8. EDIT TRANSACTION
================================== */

function editTransaction(id) {

    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) return;


    descriptionInput.value = transaction.description;

    amountInput.value = transaction.amount;

    typeInput.value = transaction.type;

    categoryInput.value = transaction.category;

    dateInput.value = transaction.date;


    editIdInput.value = transaction.id;

    formTitle.textContent = "Edit Transaction";

    submitBtn.textContent = "Save Changes";

    cancelEditBtn.classList.remove("hidden");

    errorMessage.textContent = "";


    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


/* ==================================
   9. DELETE TRANSACTION
================================== */

function deleteTransaction(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;


    transactions = transactions.filter(
        transaction => transaction.id !== id
    );


    // Reset form if currently editing deleted item.

    if (editIdInput.value === id) {

        resetForm();

    }


    saveTransactions();

    renderDashboard();

}


/* ==================================
   10. EXPENSE CATEGORY CHART
================================== */

function renderCategoryChart() {

    // Group expenses by category.

    const categoryTotals = transactions
        .filter(transaction => transaction.type === "expense")
        .reduce((result, transaction) => {

            result[transaction.category] =
                (result[transaction.category] || 0) +
                transaction.amount;

            return result;

        }, {});


    const entries = Object.entries(categoryTotals);

    categoryChart.innerHTML = "";


    if (entries.length === 0) {

        const message = document.createElement("p");

        message.className = "empty-chart";

        message.textContent =
            "Your expense chart will appear here.";

        categoryChart.appendChild(message);

        return;

    }


    // Calculate total expenses.

    const total = entries.reduce(
        (sum, [, amount]) => sum + amount,
        0
    );


    // Display category bars.

    entries
        .sort((a, b) => b[1] - a[1])
        .forEach(([category, amount]) => {

            const percentage = (amount / total) * 100;

            const row = document.createElement("div");

            row.className = "chart-row";


            const label = document.createElement("span");

            label.textContent = category;


            const bar = document.createElement("div");

            bar.className = "chart-bar";


            const fill = document.createElement("div");

            fill.className = "chart-fill";

            fill.style.width = `${percentage}%`;

            bar.appendChild(fill);


            const value = document.createElement("span");

            value.className = "chart-amount";

            value.textContent = formatCurrency(amount);


            row.append(label, bar, value);

            categoryChart.appendChild(row);

        });

}


/* ==================================
   11. RENDER COMPLETE DASHBOARD
================================== */

function renderDashboard() {

    calculateSummary();

    renderTransactions();

    renderCategoryChart();

    // Update converted balance if a rate was fetched earlier.

    if (lastConversion) {

        displayConvertedBalance();

    }

}


/* ==================================
   12. SEARCH AND FILTER
================================== */

searchInput.addEventListener("input", renderTransactions);

filterType.addEventListener("change", renderTransactions);


/* ==================================
   13. CANCEL EDIT
================================== */

cancelEditBtn.addEventListener("click", resetForm);


/* ==================================
   14. DARK / LIGHT MODE
================================== */

let isDarkMode = false;

try {

    isDarkMode = localStorage.getItem("darkMode") === "true";

} catch (error) {

    console.error("Unable to read theme preference:", error);

}


function applyTheme() {

    document.body.classList.toggle("dark", isDarkMode);

    themeToggle.textContent = isDarkMode ? "☀" : "☾";

    themeToggle.setAttribute(
        "aria-label",
        isDarkMode ? "Switch to light mode" : "Switch to dark mode"
    );

}


applyTheme();


themeToggle.addEventListener("click", () => {

    isDarkMode = !isDarkMode;

    document.body.classList.toggle("dark", isDarkMode);

    themeToggle.textContent = isDarkMode ? "☀" : "☾";

    themeToggle.setAttribute(
        "aria-label",
        isDarkMode ? "Switch to light mode" : "Switch to dark mode"
    );

    try {

        localStorage.setItem("darkMode", isDarkMode);

    } catch (error) {

        console.error("Unable to save theme preference:", error);

    }

});


/* ==================================
   15. EXPORT TRANSACTIONS AS CSV
================================== */

exportBtn.addEventListener("click", () => {

    if (transactions.length === 0) {

        alert("There are no transactions to export.");

        return;

    }


    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];


    // Escape CSV values.

    const escapeCSV = value =>
        `"${String(value).replace(/"/g, '""')}"`;


    const rows = transactions.map(transaction => [

        transaction.description,
        transaction.amount,
        transaction.type,
        transaction.category,
        transaction.date

    ]);


    const csvContent = [

        headers,
        ...rows

    ]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");


    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "fintrack-transactions.csv";


    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    alert("Transactions exported successfully!");

});


/* ==================================
   16. CURRENCY EXCHANGE API
================================== */

// Fetch exchange rate using Frankfurter API.

// Base currency is INR.

async function convertCurrency() {

    const fromCurrency = "INR";

    const toCurrency = targetCurrency.value;


    // Disable button while fetching.

    convertBtn.disabled = true;

    convertBtn.textContent = "Converting...";

    conversionResult.textContent =
        "Fetching exchange rate...";


    try {

        // Send API request.

        const response = await fetch(
            `https://api.frankfurter.dev/v2/rate/${fromCurrency}/${toCurrency}`
        );


        // Check API response.

        if (!response.ok) {

            throw new Error(
                `API request failed with status ${response.status}`
            );

        }


        // Convert JSON response into JavaScript object.

        const data = await response.json();


        // Validate exchange rate.

        if (
            typeof data.rate !== "number" ||
            !Number.isFinite(data.rate) ||
            data.rate <= 0
        ) {

            throw new Error("Invalid exchange rate received.");

        }


        // Store exchange rate.

        lastConversion = {

            currency: toCurrency,

            rate: data.rate,

            date: data.date

        };


        // Display converted amount.

        displayConvertedBalance();


    } catch (error) {

        console.error("Currency API error:", error);

        lastConversion = null;

        conversionResult.textContent =
            "Currency conversion failed. Please check your internet connection and try again.";


    } finally {

        // Enable button again.

        convertBtn.disabled = false;

        convertBtn.textContent = "Convert Balance";

    }

}


/* ==================================
   17. DISPLAY CONVERTED BALANCE
================================== */

function displayConvertedBalance() {

    if (!lastConversion) return;


    // Get latest balance.

    const balance = getCurrentBalance();


    // Calculate converted amount.

    const convertedAmount =
        balance * lastConversion.rate;


    // Format target currency.

    const formattedAmount = new Intl.NumberFormat("en-US", {

        style: "currency",

        currency: lastConversion.currency

    }).format(convertedAmount);


    // Clear old result.

    conversionResult.innerHTML = "";


    const heading = document.createElement("p");

    heading.textContent =
        `Your current balance in ${lastConversion.currency}:`;


    const amountElement = document.createElement("h3");

    amountElement.textContent = formattedAmount;


    const rateElement = document.createElement("p");

    rateElement.className = "rate-info";

    rateElement.textContent =
        `1 INR = ${lastConversion.rate} ${lastConversion.currency}`;


    const dateElement = document.createElement("p");

    dateElement.textContent =
        `Exchange rate date: ${lastConversion.date}`;


    const noteElement = document.createElement("p");

    noteElement.textContent =
        "Reference exchange rate. Your INR balance is converted using the last fetched rate.";


    conversionResult.append(

        heading,

        amountElement,

        rateElement,

        dateElement,

        noteElement

    );

}


// Handle currency conversion button.

convertBtn.addEventListener("click", convertCurrency);


// Clear previous result when target currency changes.

targetCurrency.addEventListener("change", () => {

    lastConversion = null;

    conversionResult.textContent =
        "Click Convert Balance to fetch the new exchange rate.";

});
