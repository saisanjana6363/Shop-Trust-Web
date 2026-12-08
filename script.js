// ======================================
// SHOPTRUST - URL SCANNER
// Stage 4, Feature 1
// ======================================

const websiteUrlInput = document.getElementById("websiteUrl");
const scanButton = document.getElementById("scanButton");
const scanResult = document.getElementById("scanResult");

// Check the URL when the Scan button is clicked
scanButton.addEventListener("click", scanWebsite);

function scanWebsite() {
    const enteredUrl = websiteUrlInput.value.trim();

    // Check whether the user entered a URL
    if (!enteredUrl) {
        scanResult.innerHTML = `
            <div class="empty-result">
                <h3>Please enter a website URL</h3>
                <p>Example: https://example.com</p>
            </div>
        `;
        return;
    }

    let website;

    // Read and validate the URL
    try {
        website = new URL(
            enteredUrl.includes("://")
                ? enteredUrl
                : "https://" + enteredUrl
        );

        if (!["http:", "https:"].includes(website.protocol)) {
            throw new Error("Invalid protocol");
        }
    } catch (error) {
        scanResult.innerHTML = `
            <div class="empty-result">
                <h3>Invalid website address</h3>
                <p>Please enter a valid URL.</p>
            </div>
        `;
        return;
    }

    const hostname = website.hostname.toLowerCase();
    const warnings = [];
    let deductions = 0;

    // 1. Check HTTP connection
    if (website.protocol === "http:") {
        warnings.push("This website uses HTTP instead of HTTPS.");
        deductions += 5;
    }

    // 2. Check suspicious top-level domains
    const suspiciousTlds = [
        ".top", ".xyz", ".click", ".work",
        ".buzz", ".shop", ".live"
    ];

    if (suspiciousTlds.some(tld => hostname.endsWith(tld))) {
        warnings.push("The website uses a TLD that deserves extra checking.");
        deductions += 4;
    }

    // 3. Check known URL shorteners
    const shorteners = [
        "bit.ly", "tinyurl.com", "t.co",
        "is.gd", "cutt.ly", "shorturl.at"
    ];

    if (shorteners.includes(hostname)) {
        warnings.push("This is a shortened URL. Its final destination is hidden.");
        deductions += 5;
    }

    // 4. Check for IP address instead of domain name
    const isIpAddress =
        /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);

    if (isIpAddress) {
        warnings.push("The website uses an IP address instead of a normal domain.");
        deductions += 7;
    }

    // 5. Check for too many subdomains
    const parts = hostname.split(".");

    if (parts.length > 4) {
        warnings.push("The website has an unusually large number of subdomains.");
        deductions += 4;
    }

    // 6. Check for embedded login credentials
    if (website.username || website.password) {
        warnings.push("The URL contains embedded login credentials.");
        deductions += 8;
    }

    // 7. Check for possible brand impersonation
    const knownBrands = {
        amazon: ["amazon.com", "amazon.in"],
        flipkart: ["flipkart.com"],
        google: ["google.com"],
        microsoft: ["microsoft.com"],
        apple: ["apple.com"],
        paypal: ["paypal.com"]
    };

    for (const brand in knownBrands) {
        if (
            hostname.includes(brand) &&
            !knownBrands[brand].some(
                domain =>
                    hostname === domain ||
                    hostname.endsWith("." + domain)
            )
        ) {
            warnings.push(
                `The domain contains the brand name "${brand}" but does not match its listed official domain.`
            );
            deductions += 7;
        }
    }

    // URL category is worth 30 points
    const urlScore = Math.max(0, 30 - deductions);

    // Preliminary score: only URL warnings have been checked.
    // Other categories have NOT been checked yet.
    const preliminaryScore = 100 - deductions;

    let riskLabel = "Lower concern";

    if (preliminaryScore < 45) {
        riskLabel = "High concern";
    } else if (preliminaryScore < 75) {
        riskLabel = "Caution";
    }
    updateSafetyAdvisor(warnings);
    saveScanHistory(website.href, preliminaryScore);

    // Show the scan results
    scanResult.innerHTML = `
        <div class="scan-results">
            <h3>Website Scan Results</h3>

            <h2>${preliminaryScore}/100</h2>
            <p><strong>${riskLabel}</strong></p>

            <p>
                URL/domain points:
                <strong>${urlScore}/30</strong>
            </p>

            <p>
                Other categories (price, reviews, policies and seller):
                <strong>Not checked yet</strong>
            </p>

            <h3>Warnings Found</h3>

            ${
                warnings.length > 0
                    ? `<ul>${warnings.map(
                        warning => `<li>${warning}</li>`
                    ).join("")}</ul>`
                    : "<p>No URL warning signs were detected by these checks.</p>"
            }

            <p>
                <strong>Important:</strong>
                This is a preliminary, rule-based URL check.
                It does not prove that a website is safe or fraudulent.
            </p>
        </div>
    `;
}


// ======================================
// SHOPTRUST - REVIEW ANALYSER
// Stage 4, Feature 2
// ======================================

const reviewInput = document.getElementById("reviewInput");
const reviewButton = document.getElementById("reviewButton");
const reviewResult = document.getElementById("reviewResult");

reviewButton.addEventListener("click", analyseReviews);

function analyseReviews() {
    const text = reviewInput.value.trim();

    if (!text) {
        reviewResult.innerHTML = `
            <p>Please enter some product reviews first.</p>
        `;
        return;
    }

    // Separate reviews using new lines
    const reviews = text
        .split("\n")
        .map(review => review.trim())
        .filter(review => review.length > 0);

    if (reviews.length < 2) {
        reviewResult.innerHTML = `
            <p>Please enter at least two reviews to analyse.</p>
        `;
        return;
    }

    const warnings = [];

    // Check for very short reviews
    const shortReviews = reviews.filter(
        review => review.split(/\s+/).length < 4
    );

    if (shortReviews.length > 0) {
        warnings.push(
            `${shortReviews.length} very short review(s) found.`
        );
    }

    // Check excessive exclamation marks
    const promotionalPunctuation = reviews.filter(
        review => (review.match(/!/g) || []).length >= 3
    );

    if (promotionalPunctuation.length > 0) {
        warnings.push(
            `${promotionalPunctuation.length} review(s) contain excessive exclamation marks.`
        );
    }

    // Check promotional words
    const promotionalWords = [
        "buy now",
        "best product",
        "limited offer",
        "100% guaranteed",
        "must buy",
        "amazing deal"
    ];

    const promotionalReviews = reviews.filter(review =>
        promotionalWords.some(word =>
            review.toLowerCase().includes(word)
        )
    );

    if (promotionalReviews.length > 0) {
        warnings.push(
            `${promotionalReviews.length} review(s) contain promotional wording.`
        );
    }

    // Check repeated reviews
    const normalizedReviews = reviews.map(review =>
        review.toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim()
    );

    const repeatedReviews = normalizedReviews.filter(
        (review, index) =>
            normalizedReviews.indexOf(review) !== index
    );

    if (repeatedReviews.length > 0) {
        warnings.push(
            `${repeatedReviews.length} repeated review(s) detected.`
        );
    }

    // Check reviews with similar wording
    const similarReviews = [];

    for (let i = 0; i < normalizedReviews.length; i++) {
        for (let j = i + 1; j < normalizedReviews.length; j++) {
            const words1 = new Set(normalizedReviews[i].split(" "));
            const words2 = new Set(normalizedReviews[j].split(" "));

            const commonWords = [...words1].filter(
                word => word.length > 3 && words2.has(word)
            );

            const similarity =
                commonWords.length /
                Math.max(1, Math.min(words1.size, words2.size));

            if (similarity >= 0.75) {
                similarReviews.push([i, j]);
            }
        }
    }

    if (similarReviews.length > 0) {
        warnings.push(
            `${similarReviews.length} pair(s) of reviews use very similar wording.`
        );
    }

    // Display results
    reviewResult.innerHTML = `
        <h4>Review Analysis Results</h4>

        <p>Total reviews analysed: <strong>${reviews.length}</strong></p>

        <h4>Warning Signs</h4>

        ${
            warnings.length > 0
                ? `<ul>${warnings.map(warning =>
                    `<li>${warning}</li>`
                ).join("")}</ul>`
                : "<p>No warning patterns were detected by these checks.</p>"
        }

        <p>
            <strong>Note:</strong> These are automated warning signals.
            They do not prove that reviews are fake.
        </p>
    `;
}



// ======================================
// SHOPTRUST - DISCOUNT CALCULATOR
// Stage 4, Feature 3
// ======================================

const originalPriceInput = document.getElementById("originalPrice");
const discountedPriceInput = document.getElementById("discountedPrice");
const discountButton = document.getElementById("discountButton");
const discountResult = document.getElementById("discountResult");

discountButton.addEventListener("click", calculateDiscount);

function calculateDiscount() {

    const originalPrice = Number(originalPriceInput.value);
    const discountedPrice = Number(discountedPriceInput.value);

    // Check input values
    if (
        originalPriceInput.value.trim() === "" ||
        discountedPriceInput.value.trim() === "" ||
        !Number.isFinite(originalPrice) ||
        !Number.isFinite(discountedPrice) ||
        originalPrice <= 0 ||
        discountedPrice < 0
    ) {
        discountResult.innerHTML = `
            <p>Please enter valid prices greater than zero
            for the original price and a non-negative discounted price.</p>
        `;
        return;
    }

    if (discountedPrice > originalPrice) {
        discountResult.innerHTML = `
            <p>Discounted price cannot be higher than original price.</p>
        `;
        return;
    }

    // Calculate savings and discount
    const moneySaved = originalPrice - discountedPrice;

    const discountPercentage =
        (moneySaved / originalPrice) * 100;

    const finalPrice = discountedPrice;

    // Format amounts in Indian Rupees
    const formatRupees = amount =>
        "₹" + amount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    // Check unusually high discounts
    let warningMessage = "";

    if (discountPercentage >= 70) {
        warningMessage = `
            <p class="warning">
                ⚠️ This is an unusually high discount.
                Verify the seller and product carefully before paying.
                A high discount alone does not prove fraud.
            </p>
        `;
    } else {
        warningMessage = `
            <p>No unusually high discount warning was triggered.</p>
        `;
    }

    // Display results
    discountResult.innerHTML = `
        <h4>Discount Calculation Results</h4>

        <p>Original Price:
            <strong>${formatRupees(originalPrice)}</strong>
        </p>

        <p>Discounted Price:
            <strong>${formatRupees(discountedPrice)}</strong>
        </p>

        <p>Money Saved:
            <strong>${formatRupees(moneySaved)}</strong>
        </p>

        <p>Discount Percentage:
            <strong>${discountPercentage.toFixed(2)}%</strong>
        </p>

        <p>Final Amount to Pay:
            <strong>${formatRupees(finalPrice)}</strong>
        </p>

        ${warningMessage}
    `;
}



// ======================================
// SHOPTRUST - SAFETY ADVISOR
// Stage 4, Feature 4
// ======================================

function updateSafetyAdvisor(warnings) {
    const advisorResult = document.getElementById("advisorResult");

    if (!advisorResult) return;

    let recommendations = [];

    if (warnings.some(w => w.includes("HTTP"))) {
        recommendations.push(
            "Avoid entering passwords or payment details on an HTTP connection."
        );
    }

    if (warnings.some(w => w.includes("TLD"))) {
        recommendations.push(
            "Check the domain carefully and verify the store through its official source."
        );
    }

    if (warnings.some(w => w.includes("shortened URL"))) {
        recommendations.push(
            "Find out where the shortened link leads before trusting it."
        );
    }

    if (warnings.some(w => w.includes("IP address"))) {
        recommendations.push(
            "Verify the website owner's identity before making a purchase."
        );
    }

    if (warnings.some(w => w.includes("subdomains"))) {
        recommendations.push(
            "Check the actual registered domain rather than relying on the website's appearance."
        );
    }

    if (warnings.some(w => w.includes("credentials"))) {
        recommendations.push(
            "Do not use links containing embedded login credentials."
        );
    }

    if (warnings.some(w => w.includes("brand name"))) {
        recommendations.push(
            "Visit the brand's official website directly instead of trusting this address."
        );
    }

    if (recommendations.length === 0) {
        recommendations.push(
            "No URL warning signs were detected by the current checks."
        );
    }

    recommendations.push(
        "Check seller contact information, refund policies, independent reviews and payment options before purchasing."
    );

    advisorResult.innerHTML = `
        <h4>Safety Recommendations</h4>
        <ul>
            ${recommendations.map(item => `<li>${item}</li>`).join("")}
        </ul>
        <p><strong>Remember:</strong> These recommendations do not guarantee that a website is safe.</p>
    `;
}


// =====================================
// FEATURE 5: COMPARE TWO WEBSITES
// =====================================

const compareUrl1 = document.getElementById("compareUrl1");
const compareUrl2 = document.getElementById("compareUrl2");
const compareButton = document.getElementById("compareButton");
const compareResult = document.getElementById("compareResult");

// Analyse a URL and return its warning signs
function analyseComparisonURL(input) {
    const warnings = [];

    try {
        let value = input.trim();

        if (!value) {
            return { error: "Please enter both website URLs." };
        }

        if (!/^https?:\/\//i.test(value)) {
            value = "https://" + value;
        }

        const url = new URL(value);
        const hostname = url.hostname.toLowerCase();

        if (url.protocol === "http:") {
            warnings.push("Website uses HTTP instead of HTTPS.");
        }

        const unusualTLDs = [
            ".top", ".xyz", ".click", ".work",
            ".buzz", ".shop", ".live"
        ];

        if (unusualTLDs.some(tld => hostname.endsWith(tld))) {
            warnings.push("Website uses a selected unusual domain ending.");
        }

        const shorteners = [
            "bit.ly", "tinyurl.com", "t.co",
            "is.gd", "cutt.ly", "shorturl.at"
        ];

        if (shorteners.includes(hostname)) {
            warnings.push("Website uses a URL shortening service.");
        }

        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
            warnings.push("Website uses an IP address instead of a domain name.");
        }

        if (hostname.split(".").length > 4) {
            warnings.push("Website has many subdomains.");
        }

        if (url.username || url.password) {
            warnings.push("URL contains embedded login credentials.");
        }

        const brands = [
            "amazon", "flipkart", "google",
            "microsoft", "apple", "paypal"
        ];

        for (const brand of brands) {
            if (
                hostname.includes(brand) &&
                !hostname.endsWith(brand + ".com") &&
                !hostname.endsWith(brand + ".in")
            ) {
                warnings.push(
                    "Domain contains a well-known brand name. Verify its authenticity."
                );
                break;
            }
        }

        return {
            url: url.href,
            hostname: hostname,
            warnings: warnings,
            score: Math.max(0, 100 - warnings.length * 15)
        };

    } catch (error) {
        return { error: "Please enter a valid website URL." };
    }
}

// Compare button action
compareButton.addEventListener("click", function () {

    const first = analyseComparisonURL(compareUrl1.value);
    const second = analyseComparisonURL(compareUrl2.value);

    if (first.error || second.error) {
        compareResult.innerHTML =
            `<p>${first.error || second.error}</p>`;
        return;
    }

    let comparisonMessage = "";

    if (first.score > second.score) {
        comparisonMessage = "Website 1 has fewer detected warning signs.";
    } else if (second.score > first.score) {
        comparisonMessage = "Website 2 has fewer detected warning signs.";
    } else {
        comparisonMessage = "Both websites have the same preliminary score.";
    }

    function createComparisonCard(result, title) {
        const warningList = result.warnings.length
            ? result.warnings.map(warning => `<li>${warning}</li>`).join("")
            : "<li>No warning signs detected by these URL checks.</li>";

        return `
            <div class="comparison-result-card">
                <h3>${title}</h3>
                <p><strong>Domain:</strong> ${result.hostname}</p>
                <p><strong>Preliminary URL score:</strong> ${result.score}/100</p>
                <p><strong>Detected warnings:</strong> ${result.warnings.length}</p>
                <ul>${warningList}</ul>
            </div>
        `;
    }

    compareResult.innerHTML = `
        <h3>Website Comparison Results</h3>
        <div class="comparison-results">
            ${createComparisonCard(first, "Website 1")}
            ${createComparisonCard(second, "Website 2")}
        </div>
        <p><strong>Comparison:</strong> ${comparisonMessage}</p>
        <p class="disclaimer">
            These are preliminary URL checks, not complete trust scores.
            Fewer warnings do not guarantee that a website is safe.
        </p>
    `;
});


 // =====================================
 // FEATURE 6: BEFORE YOU PAY CHECKLIST
 // =====================================

const safetyChecks = document.querySelectorAll(".safety-check");
const progressText = document.getElementById("progressText");
const progressBar = document.getElementById("progressBar");
const checklistMessage = document.getElementById("checklistMessage");

// Load saved checklist progress
const savedChecklist = JSON.parse(
    localStorage.getItem("shopTrustChecklist") || "[]"
);

safetyChecks.forEach((checkbox, index) => {
    checkbox.checked = savedChecklist[index] === true;
});

// Update progress whenever a checkbox changes
function updateChecklist() {
    let completed = 0;
    const checklistStatus = [];

    safetyChecks.forEach((checkbox) => {
        checklistStatus.push(checkbox.checked);

        if (checkbox.checked) {
            completed++;
        }
    });

    const percentage = Math.round(
        (completed / safetyChecks.length) * 100
    );

    progressText.textContent = percentage + "% Completed";
    progressBar.style.width = percentage + "%";

    if (completed === safetyChecks.length) {
        checklistMessage.textContent =
            "All checks completed! Review your results carefully before paying.";
    } else {
        checklistMessage.textContent =
            completed + " of " + safetyChecks.length +
            " checks completed. Please review the remaining checks.";
    }

    localStorage.setItem(
        "shopTrustChecklist",
        JSON.stringify(checklistStatus)
    );
}

// Listen for checkbox changes
safetyChecks.forEach((checkbox) => {
    checkbox.addEventListener("change", updateChecklist);
});

// Show saved progress when the page opens
updateChecklist();


 // =====================================
 // FEATURE 7: SCAN HISTORY
 // =====================================

const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistoryButton");

// Save a new scan
function saveScanHistory(websiteURL, score) {
    let history = JSON.parse(
        localStorage.getItem("shopTrustHistory") || "[]"
    );

    const newScan = {
        url: websiteURL,
        score: score,
        date: new Date().toLocaleString()
    };

    // Add newest scan first
    history.unshift(newScan);

    // Keep only the latest 10 scans
    history = history.slice(0, 10);

    localStorage.setItem(
        "shopTrustHistory",
        JSON.stringify(history)
    );

    displayScanHistory();
}

// Display saved scans
function displayScanHistory() {
    const history = JSON.parse(
        localStorage.getItem("shopTrustHistory") || "[]"
    );

    if (history.length === 0) {
        historyList.innerHTML =
            '<p class="empty-history">No scans yet. Your scan history will appear here.</p>';
        return;
    }

    historyList.innerHTML = history.map(scan => `
        <div class="history-item">
            <p><strong>Website:</strong> ${escapeHistoryText(scan.url)}</p>
            <p><strong>Preliminary URL score:</strong> ${scan.score}/100</p>
            <p><strong>Date:</strong> ${escapeHistoryText(scan.date)}</p>
        </div>
    `).join("");
}

// Safely display saved text
function escapeHistoryText(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Clear scan history
clearHistoryButton.addEventListener("click", function () {
    localStorage.removeItem("shopTrustHistory");
    displayScanHistory();
});

// Display history when website opens
displayScanHistory();