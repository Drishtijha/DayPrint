
const receiptDate = document.getElementById("receiptDate");
const activityForm = document.getElementById("activityForm");
const activityName = document.getElementById("activityName");
const category = document.getElementById("category");
const duration = document.getElementById("duration");
const formMessage = document.getElementById("formMessage");
const activityList = document.getElementById("activityList");
const activityCount = document.getElementById("activityCount");
const clearAllButton = document.getElementById("clearAllButton");
const printButton = document.getElementById("printButton");
const receiptItems = document.getElementById("receiptItems");
const totalTime = document.getElementById("totalTime");
const productiveTime = document.getElementById("productiveTime");
const receiptCode = document.getElementById("receiptCode");

const today = new Date();
const todayKey = today.toISOString().slice(0, 10);
const storageKey = "dayprint-daily-activities";
const productiveCategories = ["Study", "Work", "Health"];

let activities = loadActivities();

receiptDate.textContent = today.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
}).toUpperCase();
receiptCode.textContent =
    "NO. " + todayKey.replaceAll("-", "") + "  •  MADE WITH INTENTION";

activityForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = activityName.value.trim();
    const selectedCategory = category.value;
    const time = Number(duration.value);

    if (name.length < 2) {
        showFormMessage("Give your activity a name.", activityName);
        return;
    }

    if (!Number.isInteger(time) || time < 1 || time > 1440) {
        showFormMessage("Enter a time from 1 to 1440 minutes.", duration);
        return;
    }

    activities.push({
        id: createId(),
        name: name,
        category: selectedCategory,
        duration: time
    });

    saveActivities();
    render();
    activityForm.reset();
    category.value = "Study";
    formMessage.textContent = "Added to today's receipt.";
    formMessage.className = "form-message success";
    activityName.focus();
});

clearAllButton.addEventListener("click", function() {
    if (activities.length === 0) {
        return;
    }

    if (window.confirm("Clear all activities from today?")) {
        activities = [];
        saveActivities();
        render();
        showFormMessage("Today's receipt has been cleared.");
    }
});

printButton.addEventListener("click", function() {
    window.print();
});

activityList.addEventListener("click", function(event) {
    const removeButton = event.target.closest("[data-remove-id]");

    if (!removeButton) {
        return;
    }

    activities = activities.filter(function(activity) {
        return activity.id !== removeButton.dataset.removeId;
    });

    saveActivities();
    render();
});

function createId() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
}

function loadActivities() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));

        if (saved && saved.date === todayKey && Array.isArray(saved.activities)) {
            return saved.activities.filter(function(activity) {
                return activity &&
                    typeof activity.name === "string" &&
                    typeof activity.category === "string" &&
                    Number.isInteger(activity.duration);
            });
        }
    } catch (error) {
        console.warn("DayPrint could not load saved activities.", error);
    }

    return [];
}

function saveActivities() {
    try {
        localStorage.setItem(storageKey, JSON.stringify({
            date: todayKey,
            activities: activities
        }));
    } catch (error) {
        console.warn("DayPrint could not save activities.", error);
        showFormMessage("This browser could not save your changes.");
    }
}

function showFormMessage(message, field) {
    formMessage.textContent = message;
    formMessage.className = "form-message error";

    if (field) {
        field.focus();
    }
}

function render() {
    renderActivities();
    updateReceipt();
    activityCount.textContent = String(activities.length);
    clearAllButton.hidden = activities.length === 0;
}

function renderActivities() {
    activityList.replaceChildren();

    if (activities.length === 0) {
        const empty = document.createElement("p");
        empty.className = "activity-empty";
        empty.textContent = "No activities yet. Start with one small win.";
        activityList.appendChild(empty);
        return;
    }

    activities.forEach(function(activity) {
        const card = document.createElement("article");
        card.className = "activity-card";

        const color = document.createElement("span");
        color.className = "category-mark " + activity.category.toLowerCase();
        color.setAttribute("aria-hidden", "true");

        const content = document.createElement("div");
        content.className = "activity-content";

        const name = document.createElement("h4");
        name.textContent = activity.name;

        const details = document.createElement("p");
        details.textContent =
            activity.category + " • " + formatDuration(activity.duration);

        content.append(name, details);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-button";
        removeButton.dataset.removeId = activity.id;
        removeButton.setAttribute("aria-label", "Remove " + activity.name);
        removeButton.textContent = "×";

        card.append(color, content, removeButton);
        activityList.appendChild(card);
    });
}

function updateReceipt() {
    receiptItems.replaceChildren();

    if (activities.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "YOUR DAY IS WAITING TO BE PRINTED...";
        receiptItems.appendChild(empty);
    } else {
        activities.forEach(function(activity) {
            const item = document.createElement("div");
            item.className = "receipt-item";

            const name = document.createElement("span");
            name.textContent = activity.name;

            const time = document.createElement("span");
            time.textContent = formatDuration(activity.duration);

            item.append(name, time);
            receiptItems.appendChild(item);
        });
    }

    const total = activities.reduce(function(sum, activity) {
        return sum + activity.duration;
    }, 0);

    const productive = activities.reduce(function(sum, activity) {
        return productiveCategories.includes(activity.category)
            ? sum + activity.duration
            : sum;
    }, 0);

    totalTime.textContent = formatDuration(total);
    productiveTime.textContent = formatDuration(productive);
}

function formatDuration(minutes) {
    if (minutes < 60) {
        return minutes + " MIN";
    }

    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder === 0 ? hours + " HR" : hours + " HR " + remainder + " MIN";
}

render();
