
/* ==================================
   1. Select HTML Elements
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


/* ==================================
   2. Initialize Application
================================== */

// Retrieve previously saved transactions.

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
}

dateInput.value = getTodayDate();

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

renderDashboard();


/* ==================================
   3. Utility Functions
================================== */

// Get today's date in YYYY-MM-DD format.

function getTodayDate() {
    const today = new Date();
    const offset = today.getTimezoneOffset();

    return new Date(today.getTime() - offset * 60000)
        .toISOString()
        .split("T")[0];
}


// Format numbers as Indian Rupees.

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);
}


// Save data in browser LocalStorage.

function saveTransactions() {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
}


/* ==================================
   4. Add or Update Transaction
================================== */

transactionForm.addEventListener("submit", function(event) {

    // Prevent the page from refreshing.
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Validate form fields.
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

    // Validate date format and prevent future dates.
    const selectedDate = new Date(date + "T00:00:00");

    if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate > new Date(getTodayDate() + "T23:59:59")
    ) {
        errorMessage.textContent =
            "Please enter a valid date that is not in the future.";
        return;
    }

    errorMessage.textContent = "";

    const existingId = editIdInput.value;

    if (existingId) {

        // Update an existing transaction.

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

        // Create a new transaction.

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
   5. Reset Form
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
   6. Display Transactions
================================== */

function renderTransactions() {

    // Apply search and filter.

    const searchTerm = searchInput.value.toLowerCase().trim();

    const selectedType = filterType.value;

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

    // Show empty state when there are no matching records.

    if (filteredTransactions.length === 0) {

        transactionList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">₹</div>
                <h3>No transactions found</h3>
                <p>Add a transaction or change your search filters.</p>
            </div>
        `;

        return;
    }

    // Generate transaction elements.

    filteredTransactions.forEach(transaction => {

        const isIncome = transaction.type === "income";

        const item = document.createElement("div");

        item.className = "transaction-item";

        const icon = isIncome ? "↗" : "↘";

        const formattedDate = new Date(
            transaction.date + "T00:00:00"
        ).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

        // Build the transaction card safely.

        const iconElement = document.createElement("div");
        iconElement.className = `transaction-icon ${
            isIncome ? "income-icon" : "expense-icon"
        }`;
        iconElement.textContent = icon;

        const details = document.createElement("div");
        details.className = "transaction-details";

        const title = document.createElement("h3");
        title.textContent = transaction.description;

        const metadata = document.createElement("p");
        metadata.textContent =
            `${transaction.category} • ${formattedDate}`;

        details.append(title, metadata);

        const right = document.createElement("div");
        right.className = "transaction-right";

        const amountElement = document.createElement("div");
        amountElement.className = `transaction-amount ${
            isIncome ? "income-text" : "expense-text"
        }`;

        amountElement.textContent =
            `${isIncome ? "+" : "-"}${formatCurrency(transaction.amount)}`;

        const actions = document.createElement("div");
        actions.className = "transaction-actions";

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
   7. Calculate Summary
================================== */

function calculateSummary() {

    // Calculate total income.

    const totalIncome = transactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => {
            return total + transaction.amount;
        }, 0);

    // Calculate total expenses.

    const totalExpense = transactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => {
            return total + transaction.amount;
        }, 0);

    // Calculate available balance.

    const balance = totalIncome - totalExpense;

    // Update HTML elements.

    totalIncomeElement.textContent =
        formatCurrency(totalIncome);

    totalExpenseElement.textContent =
        formatCurrency(totalExpense);

    totalBalanceElement.textContent =
        formatCurrency(balance);

}


/* ==================================
   8. Edit Transaction
================================== */

function editTransaction(id) {

    const transaction = transactions.find(item => item.id === id);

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

    // Bring form into view.

    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


/* ==================================
   9. Delete Transaction
================================== */

function deleteTransaction(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmDelete) return;

    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    // Reset the form if the edited record is deleted.

    if (editIdInput.value === id) {
        resetForm();
    }

    saveTransactions();
    renderDashboard();

}


/* ==================================
   10. Expense Category Chart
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

        categoryChart.innerHTML = `
            <p class="empty-chart">
                Your expense chart will appear here.
            </p>
        `;

        return;
    }

    const total = entries.reduce(
        (sum, [, amount]) => sum + amount,
        0
    );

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
   11. Render Complete Dashboard
================================== */

function renderDashboard() {

    calculateSummary();

    renderTransactions();

    renderCategoryChart();

}


/* ==================================
   12. Search and Filter Events
================================== */

searchInput.addEventListener("input", renderTransactions);

filterType.addEventListener("change", renderTransactions);


/* ==================================
   13. Cancel Edit
================================== */

cancelEditBtn.addEventListener("click", resetForm);


/* ==================================
   14. Dark / Light Mode
================================== */

let isDarkMode = localStorage.getItem("darkMode") === "true";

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

    localStorage.setItem("darkMode", isDarkMode);

    applyTheme();

});


/* ==================================
   15. Export Transactions as CSV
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

    // Escape CSV values to handle commas and quotes.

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
