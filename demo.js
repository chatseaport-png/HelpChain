// Chat bot state
let websiteContent = null;
let chatHistory = [];

// Elements
const urlForm = document.getElementById('urlForm');
const websiteUrl = document.getElementById('websiteUrl');
const chatInterface = document.getElementById('chatInterface');
const chatMessages = document.getElementById('chatMessages');
const questionForm = document.getElementById('questionForm');
const questionInput = document.getElementById('questionInput');
const loadingState = document.getElementById('loadingState');
const initialLoading = document.getElementById('initialLoading');
const loadingContainer = document.getElementById('loadingContainer');

// Typing animation for AI responses
class TypeWriter {
    constructor(element, text, speed = 30) {
        this.element = element;
        this.text = text;
        this.speed = speed;
        this.currentChar = 0;
        this.isTyping = false;
    }

    type() {
        if (this.currentChar < this.text.length) {
            this.element.innerHTML = this.text.substring(0, this.currentChar + 1);
            this.currentChar++;
            setTimeout(() => this.type(), this.speed);
        } else {
            this.isTyping = false;
        }
    }

    start() {
        if (!this.isTyping) {
            this.isTyping = true;
            this.currentChar = 0;
            this.element.innerHTML = '';
            this.type();
        }
    }
}

// Message templates
const createMessageHTML = (content, isBot = false) => {
    return `
        <div class="flex items-start gap-4 animate-fade-in">
            <div class="w-10 h-10 rounded-full ${isBot ? 'bg-sky-100' : 'bg-purple-100'} flex items-center justify-center">
                ${isBot ? 
                    `<svg class="w-6 h-6 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>` :
                    `<svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>`
                }
            </div>
            <div class="flex-grow">
                <div class="prose prose-invert max-w-none">
                    ${content}
                </div>
            </div>
        </div>
    `;
};

// Handle website URL submission
urlForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const url = websiteUrl.value.trim();
    if (!url) return;

    // Show loading state
    loadingContainer.classList.remove('hidden');
    initialLoading.classList.remove('hidden');
    chatInterface.classList.add('hidden');
    chatMessages.innerHTML = '';
    
    try {
        // Fetch and process website content
        websiteContent = await fetchWebsiteContent(url);
        
        // Hide loading, show chat interface
        loadingContainer.classList.add('hidden');
        initialLoading.classList.add('hidden');
        chatInterface.classList.remove('hidden');
        
        // Add welcome message
        const welcomeMessage = createMessageHTML(
            `Hi! I've read the content from ${url}. What would you like to know about the website?`,
            true
        );
        chatMessages.innerHTML = welcomeMessage;
        
    } catch (error) {
        console.error('Failed to fetch website:', error);
        initialLoading.classList.add('hidden');
        const errorMessage = createMessageHTML(
            'Sorry, I had trouble reading that website. Please check the URL and try again.',
            true
        );
        chatMessages.innerHTML = errorMessage;
    }
});

// Handle question submission
questionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const question = questionInput.value.trim();
    if (!question || !websiteContent) return;

    // Add user's question to chat
    const userMessage = createMessageHTML(question, false);
    chatMessages.insertAdjacentHTML('beforeend', userMessage);
    
    // Clear input
    questionInput.value = '';
    
    // Show typing indicator
    const typingIndicator = document.createElement('div');
    typingIndicator.id = 'typingIndicator';
    typingIndicator.innerHTML = `
        <div class="flex items-start gap-4">
            <div class="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <div class="typing-indicator">
                    <span class="dot"></span>
                    <span class="dot"></span>
                    <span class="dot"></span>
                </div>
            </div>
        </div>
    `;
    chatMessages.insertAdjacentElement('beforeend', typingIndicator);
    
    try {
        // Get AI response
        const response = await getAIResponse(question, websiteContent);
        
        // Remove typing indicator
        typingIndicator.remove();
        
        // Add AI response
        const aiMessage = createMessageHTML(response, true);
        chatMessages.insertAdjacentHTML('beforeend', aiMessage);
        
    } catch (error) {
        console.error('Failed to get response:', error);
        typingIndicator.remove();
        const errorMessage = createMessageHTML(
            'Sorry, I encountered an error. Please try asking your question again.',
            true
        );
        chatMessages.insertAdjacentHTML('beforeend', errorMessage);
    }
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
});

// Function to fetch website content
async function fetchWebsiteContent(url) {
    try {
        // Ensure URL has protocol
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }
        
        // Use a CORS proxy to fetch the content
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        const htmlContent = data.contents;
        
        // Parse HTML and extract text content
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlContent, 'text/html');
        
        // Remove scripts, styles, and other non-content elements
        const elementsToRemove = doc.querySelectorAll('script, style, nav, header, footer, aside');
        elementsToRemove.forEach(el => el.remove());
        
        // Extract meaningful content
        const contentElements = doc.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, div');
        let extractedText = '';
        
        contentElements.forEach(el => {
            const text = el.textContent.trim();
            if (text.length > 20 && !text.match(/^(cookie|privacy|terms)/i)) {
                extractedText += text + '\n\n';
            }
        });
        
        // Also get meta description and title
        const title = doc.querySelector('title')?.textContent || '';
        const description = doc.querySelector('meta[name="description"]')?.getAttribute('content') || '';
        
        return {
            url: url,
            title: title,
            description: description,
            content: extractedText.slice(0, 8000), // Limit content length
            timestamp: new Date().toISOString()
        };
        
    } catch (error) {
        console.error('Error fetching website:', error);
        throw new Error('Failed to fetch website content');
    }
}

// Function to get AI response
async function getAIResponse(question, websiteData) {
    try {
        // Simulate AI processing time
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Analyze the question and website content
        const analysis = analyzeQuestion(question, websiteData);
        return analysis;
        
    } catch (error) {
        console.error('Error generating AI response:', error);
        throw new Error('Failed to generate response');
    }
}

// Enhanced AI analysis function
function analyzeQuestion(question, websiteData) {
    const q = question.toLowerCase();
    const content = websiteData.content.toLowerCase();
    const title = websiteData.title.toLowerCase();
    const description = websiteData.description.toLowerCase();
    
    // Question type detection
    let response = '';
    
    if (q.includes('what') && (q.includes('company') || q.includes('business') || q.includes('site'))) {
        response = analyzeCompanyInfo(websiteData);
    }
    else if (q.includes('price') || q.includes('cost') || q.includes('pricing') || q.includes('$')) {
        response = analyzePricing(websiteData);
    }
    else if (q.includes('contact') || q.includes('email') || q.includes('phone') || q.includes('reach')) {
        response = analyzeContactInfo(websiteData);
    }
    else if (q.includes('service') || q.includes('product') || q.includes('offer') || q.includes('do')) {
        response = analyzeServices(websiteData);
    }
    else if (q.includes('location') || q.includes('address') || q.includes('where')) {
        response = analyzeLocation(websiteData);
    }
    else if (q.includes('how') && q.includes('work')) {
        response = analyzeHowItWorks(websiteData);
    }
    else if (q.includes('feature') || q.includes('benefit') || q.includes('advantage')) {
        response = analyzeFeatures(websiteData);
    }
    else if (q.includes('review') || q.includes('testimonial') || q.includes('customer')) {
        response = analyzeReviews(websiteData);
    }
    else {
        response = generalAnalysis(question, websiteData);
    }
    
    return response;
}

function analyzeCompanyInfo(websiteData) {
    const content = websiteData.content;
    const title = websiteData.title;
    
    let info = `Based on the website analysis:\n\n`;
    info += `**Company:** ${title}\n\n`;
    
    if (websiteData.description) {
        info += `**Description:** ${websiteData.description}\n\n`;
    }
    
    // Look for about section
    const aboutMatch = content.match(/(about us|about|our story|who we are)[^.]*[.!?]/gi);
    if (aboutMatch) {
        info += `**About:** ${aboutMatch[0]}\n\n`;
    }
    
    return info + `You can find more details at ${websiteData.url}`;
}

function analyzePricing(websiteData) {
    const content = websiteData.content;
    
    // Look for pricing patterns
    const pricePatterns = [
        /\$[\d,]+(?:\.\d{2})?/g,
        /[\d,]+\s*(?:dollars?|usd)/gi,
        /free|trial|subscription|monthly|yearly|annual/gi,
        /pricing|cost|price|fee|charge/gi
    ];
    
    let pricingInfo = "Here's what I found about pricing:\n\n";
    let foundPricing = false;
    
    pricePatterns.forEach(pattern => {
        const matches = content.match(pattern);
        if (matches) {
            foundPricing = true;
            pricingInfo += `• ${matches.slice(0, 3).join(', ')}\n`;
        }
    });
    
    if (!foundPricing) {
        pricingInfo = "I couldn't find specific pricing information on this website. You may need to contact them directly for pricing details.";
    }
    
    return pricingInfo;
}

function analyzeContactInfo(websiteData) {
    const content = websiteData.content;
    
    let contactInfo = "Here's the contact information I found:\n\n";
    
    // Email pattern
    const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emails = content.match(emailPattern);
    if (emails) {
        contactInfo += `**Email:** ${emails[0]}\n\n`;
    }
    
    // Phone pattern
    const phonePattern = /(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}/g;
    const phones = content.match(phonePattern);
    if (phones) {
        contactInfo += `**Phone:** ${phones[0]}\n\n`;
    }
    
    // Look for contact section
    const contactMatch = content.match(/(contact us|get in touch|reach out)[^.]*[.!?]/gi);
    if (contactMatch) {
        contactInfo += `**Contact Info:** ${contactMatch[0]}\n\n`;
    }
    
    if (!emails && !phones && !contactMatch) {
        contactInfo = "I couldn't find specific contact information on this page. Try looking for a 'Contact' or 'About' page on their website.";
    }
    
    return contactInfo;
}

function analyzeServices(websiteData) {
    const content = websiteData.content;
    
    let services = "Here are the services/products I found:\n\n";
    
    // Look for service-related keywords
    const serviceKeywords = ['service', 'product', 'offer', 'solution', 'feature'];
    let foundServices = [];
    
    serviceKeywords.forEach(keyword => {
        const regex = new RegExp(`([^.]*${keyword}[^.]*[.!?])`, 'gi');
        const matches = content.match(regex);
        if (matches) {
            foundServices = foundServices.concat(matches.slice(0, 2));
        }
    });
    
    if (foundServices.length > 0) {
        foundServices.forEach(service => {
            services += `• ${service.trim()}\n\n`;
        });
    } else {
        services = "I couldn't find specific service information on this page. The website may have this information in other sections.";
    }
    
    return services;
}

function analyzeLocation(websiteData) {
    const content = websiteData.content;
    
    // Look for location patterns
    const locationPatterns = [
        /\b\d+\s+[A-Za-z\s]+(?:street|st|avenue|ave|road|rd|drive|dr|blvd|boulevard)\b/gi,
        /\b[A-Za-z\s]+,\s*[A-Z]{2}\s*\d{5}/g,
        /\b(?:located|based|headquarters|office)\s+(?:in|at)\s+[A-Za-z\s,]+/gi
    ];
    
    let locationInfo = "Location information:\n\n";
    let foundLocation = false;
    
    locationPatterns.forEach(pattern => {
        const matches = content.match(pattern);
        if (matches) {
            foundLocation = true;
            matches.slice(0, 2).forEach(match => {
                locationInfo += `• ${match.trim()}\n\n`;
            });
        }
    });
    
    if (!foundLocation) {
        locationInfo = "I couldn't find specific location information on this website.";
    }
    
    return locationInfo;
}

function analyzeHowItWorks(websiteData) {
    const content = websiteData.content;
    
    // Look for process-related content
    const processPatterns = [
        /(?:step|process|how it works|how we work)[^.]*[.!?]/gi,
        /(?:first|second|third|1\.|2\.|3\.)[^.]*[.!?]/gi
    ];
    
    let processInfo = "Here's how it works:\n\n";
    let foundProcess = false;
    
    processPatterns.forEach(pattern => {
        const matches = content.match(pattern);
        if (matches) {
            foundProcess = true;
            matches.slice(0, 3).forEach(match => {
                processInfo += `• ${match.trim()}\n\n`;
            });
        }
    });
    
    if (!foundProcess) {
        processInfo = "I couldn't find specific process information on this page.";
    }
    
    return processInfo;
}

function analyzeFeatures(websiteData) {
    const content = websiteData.content;
    
    // Look for features and benefits
    const featurePatterns = [
        /(?:feature|benefit|advantage|capability)[^.]*[.!?]/gi,
        /(?:includes|offers|provides)[^.]*[.!?]/gi
    ];
    
    let featureInfo = "Key features and benefits:\n\n";
    let foundFeatures = false;
    
    featurePatterns.forEach(pattern => {
        const matches = content.match(pattern);
        if (matches) {
            foundFeatures = true;
            matches.slice(0, 3).forEach(match => {
                featureInfo += `• ${match.trim()}\n\n`;
            });
        }
    });
    
    if (!foundFeatures) {
        featureInfo = "I couldn't find specific feature information on this page.";
    }
    
    return featureInfo;
}

function analyzeReviews(websiteData) {
    const content = websiteData.content;
    
    // Look for testimonials and reviews
    const reviewPatterns = [
        /(?:testimonial|review|customer says|client says)[^.]*[.!?]/gi,
        /(?:"[^"]*"|'[^']*')(?:\s*-\s*[A-Za-z\s]+)?/g
    ];
    
    let reviewInfo = "Customer feedback:\n\n";
    let foundReviews = false;
    
    reviewPatterns.forEach(pattern => {
        const matches = content.match(pattern);
        if (matches) {
            foundReviews = true;
            matches.slice(0, 2).forEach(match => {
                reviewInfo += `• ${match.trim()}\n\n`;
            });
        }
    });
    
    if (!foundReviews) {
        reviewInfo = "I couldn't find customer reviews or testimonials on this page.";
    }
    
    return reviewInfo;
}

function generalAnalysis(question, websiteData) {
    const content = websiteData.content;
    const searchTerms = question.toLowerCase().split(' ').filter(word => 
        word.length > 3 && !['what', 'how', 'where', 'when', 'why', 'this', 'that', 'with', 'from'].includes(word)
    );
    
    let relevantContent = '';
    
    // Find sentences containing the search terms
    const sentences = content.split(/[.!?]+/);
    const relevantSentences = [];
    
    sentences.forEach(sentence => {
        const lowerSentence = sentence.toLowerCase();
        const matchCount = searchTerms.filter(term => lowerSentence.includes(term)).length;
        
        if (matchCount > 0) {
            relevantSentences.push({
                sentence: sentence.trim(),
                relevance: matchCount
            });
        }
    });
    
    // Sort by relevance and take top results
    relevantSentences.sort((a, b) => b.relevance - a.relevance);
    
    if (relevantSentences.length > 0) {
        relevantContent = "Based on your question, here's what I found:\n\n";
        relevantSentences.slice(0, 3).forEach(item => {
            if (item.sentence.length > 20) {
                relevantContent += `• ${item.sentence}.\n\n`;
            }
        });
    } else {
        relevantContent = `I searched the website for information related to "${question}" but couldn't find specific details. You might want to try rephrasing your question or look for more specific information on the website.`;
    }
    
    return relevantContent;
}