class TreadBikeAssignment {
    constructor() {
        this.participants = [];
        this.bikeAssignments = {};
        this.init();
    }

    init() {
        this.createBikeLayout();
        this.setupEventListeners();
        this.loadSavedData();
    }

    createBikeLayout() {
        const bikesGrid = document.getElementById('bikes-grid');
        bikesGrid.innerHTML = '';

        // Create 38 bikes in the exact layout shown in the image
        for (let i = 1; i <= 38; i++) {
            const bike = document.createElement('div');
            bike.className = 'bike';
            bike.dataset.bikeNumber = i;
            
            bike.innerHTML = `
                <div class="bike-number">${i}</div>
            `;

            bike.addEventListener('click', () => this.handleBikeClick(i));
            bike.addEventListener('dragover', (e) => this.handleDragOver(e));
            bike.addEventListener('drop', (e) => this.handleDrop(e, i));

            bikesGrid.appendChild(bike);
        }
    }

    setupEventListeners() {
        // File upload listeners
        document.getElementById('excel-upload').addEventListener('change', (e) => this.handleExcelUpload(e));
        document.getElementById('image-upload').addEventListener('change', (e) => this.handleImageUpload(e));

        // Manual entry
        document.getElementById('add-participant').addEventListener('click', () => this.addParticipantManually());
        document.getElementById('participant-name').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addParticipantManually();
        });

        // Panel actions
        document.getElementById('auto-assign').addEventListener('click', () => this.autoAssignBikes());
        document.getElementById('clear-all').addEventListener('click', () => this.clearAllAssignments());

        // Layout actions
        document.getElementById('print-layout').addEventListener('click', () => this.printLayout());
        document.getElementById('save-layout').addEventListener('click', () => this.saveLayout());

        // Class info editing
        this.makeClassInfoEditable();
    }

    makeClassInfoEditable() {
        const editableElements = ['class-time', 'instructor'];
        editableElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('click', () => this.makeElementEditable(element));
                // Add visual hint
                element.title = 'Click to edit';
            }
        });
    }

    makeElementEditable(element) {
        if (element.querySelector('input')) return;

        const currentText = element.textContent;
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentText;
        input.className = 'inline-edit';
        input.style.cssText = `
            background: transparent;
            border: 1px solid #3b82f6;
            border-radius: 4px;
            padding: 4px 8px;
            font-size: inherit;
            font-weight: inherit;
            color: inherit;
            width: 100%;
        `;

        element.innerHTML = '';
        element.appendChild(input);
        input.focus();
        input.select();

        const saveEdit = () => {
            element.textContent = input.value || currentText;
            this.saveLayout();
        };

        input.addEventListener('blur', saveEdit);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                input.blur();
            }
        });
    }

    async handleExcelUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            let data;
            const fileName = file.name.toLowerCase();
            
            if (fileName.endsWith('.csv')) {
                data = await this.readCSVFile(file);
            } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
                data = await this.readExcelFile(file);
            } else {
                throw new Error('Unsupported file format. Please use .xlsx, .xls, or .csv files.');
            }
            
            this.processExcelData(data);
            this.showMessage(`${fileName.endsWith('.csv') ? 'CSV' : 'Excel'} file uploaded successfully!`, 'success');
        } catch (error) {
            this.showMessage('Error reading file: ' + error.message, 'error');
        }
    }

    readExcelFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet);
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsArrayBuffer(file);
        });
    }

    readCSVFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const csvText = e.target.result;
                    const jsonData = this.parseCSV(csvText);
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('Failed to read CSV file'));
            reader.readAsText(file);
        });
    }

    parseCSV(csvText) {
        const lines = csvText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        if (lines.length === 0) {
            throw new Error('CSV file is empty');
        }

        // Parse header row
        const headers = this.parseCSVLine(lines[0]);
        const data = [];

        // Parse data rows
        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i]);
            if (values.length > 0) {
                const row = {};
                headers.forEach((header, index) => {
                    row[header] = values[index] || '';
                });
                data.push(row);
            }
        }

        return data;
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];
            
            if (char === '"') {
                if (inQuotes && nextChar === '"') {
                    // Escaped quote
                    current += '"';
                    i++; // Skip next quote
                } else {
                    // Toggle quote state
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                // End of field
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        
        // Add the last field
        result.push(current.trim());
        
        return result;
    }

    processExcelData(data) {
        this.participants = [];
        this.bikeAssignments = {};

        data.forEach((row, index) => {
            // Try different possible column names
            const name = row.Name || row.name || row.Participant || row.participant || 
                        row['Participant Name'] || row['participant name'] || 
                        Object.values(row)[0]; // First column as fallback

            const bikeNumber = row['Bike Number'] || row['bike number'] || row.Bike || row.bike || 
                              row.Number || row.number || Object.values(row)[1]; // Second column as fallback

            if (name && typeof name === 'string' && name.trim()) {
                const participant = {
                    id: Date.now() + index,
                    name: name.trim(),
                    bikeNumber: bikeNumber ? parseInt(bikeNumber) : null
                };

                this.participants.push(participant);

                // Auto-assign if bike number is provided and valid
                if (participant.bikeNumber && participant.bikeNumber >= 1 && participant.bikeNumber <= 38) {
                    this.assignParticipantToBike(participant.id, participant.bikeNumber);
                }
            }
        });

        this.updateParticipantsList();
        this.updateBikeLayout();
    }

    async handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            this.showMessage('Please select a valid image file', 'error');
            return;
        }

        // Add processing visual feedback
        const uploadLabel = event.target.closest('.upload-option').querySelector('.upload-label');
        uploadLabel.classList.add('processing');
        this.showMessage('Processing image with Venice AI Vision...', 'info');
        
        try {
            const base64Image = await this.fileToBase64(file);
            const extractedData = await this.processImageWithVenice(base64Image);
            
            if (extractedData && extractedData.length > 0) {
                this.processExtractedData(extractedData);
                this.showMessage(`Successfully extracted ${extractedData.length} participants from image!`, 'success');
            } else {
                this.showMessage('No participant data found in the image. Please try a clearer image or use manual entry.', 'error');
            }
        } catch (error) {
            console.error('Error processing image:', error);
            this.showMessage('Error processing image: ' + error.message, 'error');
        } finally {
            // Remove processing visual feedback
            uploadLabel.classList.remove('processing');
        }
    }

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                // Remove the data:image/...;base64, prefix
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
        });
    }

    async processImageWithVenice(base64Image) {
        const VENICE_API_KEY = 'ntmhtbP2fr_pOQsmuLPuN_nm6lm2INWKiNcvrdEfEC';
        const VENICE_API_URL = 'https://api.venice.ai/api/v1/chat/completions';

        const prompt = `Analyze this image and extract participant names and their assigned bike numbers. 

        Look for:
        - Names of people/participants
        - Bike numbers (usually 1-38)
        - Any assignment lists or rosters
        - Tables, lists, or grids showing name-bike assignments

        IMPORTANT: Return ONLY a valid JSON object in this exact format:
        {
            "participants": [
                {"name": "John Smith", "bikeNumber": 15},
                {"name": "Jane Doe", "bikeNumber": 23}
            ]
        }

        If you can't find clear name-bike number pairs, return:
        {"participants": []}

        Do not include any other text, explanations, or formatting - just the JSON object.
        Only include entries where you can clearly identify both a name AND a bike number.`;

        const requestBody = {
            model: "mistral-31-24b", // Using Venice Medium with vision support
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: prompt
                        },
                        {
                            type: "image_url",
                            image_url: {
                                url: `data:image/jpeg;base64,${base64Image}`
                            }
                        }
                    ]
                }
            ],
            temperature: 0.1,
            max_tokens: 2000
        };

        const response = await fetch(VENICE_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${VENICE_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Venice API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('Invalid response from Venice API');
        }

        const content = data.choices[0].message.content.trim();
        let parsedData;
        
        try {
            parsedData = JSON.parse(content);
        } catch (e) {
            // If JSON parsing fails, try to extract JSON from the response
            console.log('Raw response:', content);
            
            // Try to find JSON object pattern
            const jsonObjectMatch = content.match(/\{[\s\S]*\}/);
            if (jsonObjectMatch) {
                try {
                    parsedData = JSON.parse(jsonObjectMatch[0]);
                } catch (e2) {
                    // Try to find array pattern as fallback
                    const jsonArrayMatch = content.match(/\[[\s\S]*\]/);
                    if (jsonArrayMatch) {
                        parsedData = { participants: JSON.parse(jsonArrayMatch[0]) };
                    } else {
                        throw new Error('Could not parse response as JSON. Response: ' + content.substring(0, 200));
                    }
                }
            } else {
                throw new Error('No JSON found in response. Response: ' + content.substring(0, 200));
            }
        }

        return parsedData.participants || [];
    }

    processExtractedData(extractedData) {
        this.participants = [];
        this.bikeAssignments = {};

        extractedData.forEach((item, index) => {
            if (item.name && typeof item.name === 'string' && item.name.trim()) {
                const participant = {
                    id: Date.now() + index,
                    name: item.name.trim(),
                    bikeNumber: item.bikeNumber && item.bikeNumber >= 1 && item.bikeNumber <= 38 ? item.bikeNumber : null
                };

                this.participants.push(participant);

                // Auto-assign if bike number is provided and valid
                if (participant.bikeNumber) {
                    this.assignParticipantToBike(participant.id, participant.bikeNumber);
                }
            }
        });

        this.updateParticipantsList();
        this.updateBikeLayout();
    }

    addParticipantManually() {
        const nameInput = document.getElementById('participant-name');
        const bikeInput = document.getElementById('bike-number');
        
        const name = nameInput.value.trim();
        const bikeNumber = bikeInput.value ? parseInt(bikeInput.value) : null;

        if (!name) {
            this.showMessage('Please enter a participant name', 'error');
            return;
        }

        if (bikeNumber && (bikeNumber < 1 || bikeNumber > 38)) {
            this.showMessage('Bike number must be between 1 and 38', 'error');
            return;
        }

        const participant = {
            id: Date.now(),
            name: name,
            bikeNumber: bikeNumber
        };

        this.participants.push(participant);

        if (bikeNumber) {
            this.assignParticipantToBike(participant.id, bikeNumber);
        }

        this.updateParticipantsList();
        this.updateBikeLayout();

        // Clear inputs
        nameInput.value = '';
        bikeInput.value = '';
        nameInput.focus();

        this.showMessage('Participant added successfully!', 'success');
    }

    updateParticipantsList() {
        const participantsList = document.getElementById('participants-list');
        participantsList.innerHTML = '';

        this.participants.forEach(participant => {
            const item = document.createElement('div');
            item.className = 'participant-item';
            item.draggable = true;
            item.dataset.participantId = participant.id;

            const isAssigned = Object.values(this.bikeAssignments).includes(participant.id);
            if (isAssigned) {
                item.classList.add('assigned');
            }

            item.innerHTML = `
                <span class="participant-name">${participant.name}</span>
                <span class="participant-bike">${participant.bikeNumber ? `Bike ${participant.bikeNumber}` : 'Unassigned'}</span>
            `;

            // Drag and drop functionality
            item.addEventListener('dragstart', (e) => this.handleDragStart(e, participant.id));
            item.addEventListener('dragend', (e) => this.handleDragEnd(e));

            participantsList.appendChild(item);
        });
    }

    handleDragStart(event, participantId) {
        event.dataTransfer.setData('text/plain', participantId);
        event.target.classList.add('dragging');
    }

    handleDragEnd(event) {
        event.target.classList.remove('dragging');
    }

    handleDragOver(event) {
        event.preventDefault();
        event.target.closest('.bike').classList.add('drop-zone');
    }

    handleDrop(event, bikeNumber) {
        event.preventDefault();
        const participantId = parseInt(event.dataTransfer.getData('text/plain'));
        
        // Remove drop-zone class from all bikes
        document.querySelectorAll('.bike').forEach(bike => bike.classList.remove('drop-zone'));
        
        this.assignParticipantToBike(participantId, bikeNumber);
        this.updateParticipantsList();
        this.updateBikeLayout();
    }

    handleBikeClick(bikeNumber) {
        const currentAssignment = this.bikeAssignments[bikeNumber];
        
        if (currentAssignment) {
            // Remove assignment
            delete this.bikeAssignments[bikeNumber];
            this.updateParticipantsList();
            this.updateBikeLayout();
            this.showMessage(`Bike ${bikeNumber} cleared`, 'success');
        } else {
            // Show available participants for assignment
            this.showBikeAssignmentModal(bikeNumber);
        }
    }

    showBikeAssignmentModal(bikeNumber) {
        const unassignedParticipants = this.participants.filter(p => 
            !Object.values(this.bikeAssignments).includes(p.id)
        );

        if (unassignedParticipants.length === 0) {
            this.showMessage('No unassigned participants available', 'info');
            return;
        }

        // Create a simple selection interface
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
        `;

        const content = document.createElement('div');
        content.style.cssText = `
            background: white;
            padding: 30px;
            border-radius: 12px;
            max-width: 400px;
            width: 90%;
            max-height: 80%;
            overflow-y: auto;
        `;

        content.innerHTML = `
            <h3 style="margin-bottom: 20px; color: #1e293b;">Assign to Bike ${bikeNumber}</h3>
            <div class="participant-options">
                ${unassignedParticipants.map(p => `
                    <div class="participant-option" data-participant-id="${p.id}" style="
                        padding: 12px;
                        margin-bottom: 8px;
                        background: #f8fafc;
                        border-radius: 6px;
                        cursor: pointer;
                        border: 1px solid #e2e8f0;
                        transition: all 0.3s ease;
                    ">
                        ${p.name}
                    </div>
                `).join('')}
            </div>
            <button class="cancel-btn" style="
                margin-top: 20px;
                padding: 8px 16px;
                background: #6b7280;
                color: white;
                border: none;
                border-radius: 6px;
                cursor: pointer;
                width: 100%;
            ">Cancel</button>
        `;

        modal.appendChild(content);
        document.body.appendChild(modal);

        // Add event listeners
        content.querySelectorAll('.participant-option').forEach(option => {
            option.addEventListener('mouseover', () => {
                option.style.background = '#f1f5f9';
                option.style.borderColor = '#cbd5e1';
            });
            option.addEventListener('mouseout', () => {
                option.style.background = '#f8fafc';
                option.style.borderColor = '#e2e8f0';
            });
            option.addEventListener('click', () => {
                const participantId = parseInt(option.dataset.participantId);
                this.assignParticipantToBike(participantId, bikeNumber);
                this.updateParticipantsList();
                this.updateBikeLayout();
                document.body.removeChild(modal);
                this.showMessage(`Participant assigned to Bike ${bikeNumber}`, 'success');
            });
        });

        content.querySelector('.cancel-btn').addEventListener('click', () => {
            document.body.removeChild(modal);
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });
    }

    assignParticipantToBike(participantId, bikeNumber) {
        // Remove any existing assignment for this bike
        delete this.bikeAssignments[bikeNumber];
        
        // Remove any existing assignment for this participant
        Object.keys(this.bikeAssignments).forEach(bike => {
            if (this.bikeAssignments[bike] === participantId) {
                delete this.bikeAssignments[bike];
            }
        });

        // Create new assignment
        this.bikeAssignments[bikeNumber] = participantId;

        // Update participant's bike number
        const participant = this.participants.find(p => p.id === participantId);
        if (participant) {
            participant.bikeNumber = bikeNumber;
        }
    }

    updateBikeLayout() {
        document.querySelectorAll('.bike').forEach(bike => {
            const bikeNumber = parseInt(bike.dataset.bikeNumber);
            const participantId = this.bikeAssignments[bikeNumber];
            
            // Remove existing participant display and tooltip
            const existingParticipant = bike.querySelector('.bike-participant');
            const existingTooltip = bike.querySelector('.bike-participant-tooltip');
            if (existingParticipant) {
                existingParticipant.remove();
            }
            if (existingTooltip) {
                existingTooltip.remove();
            }

            bike.classList.remove('occupied');

            if (participantId) {
                const participant = this.participants.find(p => p.id === participantId);
                if (participant) {
                    bike.classList.add('occupied');
                    
                    const participantDiv = document.createElement('div');
                    participantDiv.className = 'bike-participant';
                    
                    // Smart name display
                    const displayName = this.getDisplayName(participant.name);
                    
                    // Create two-line layout for names
                    if (displayName.isMultiLine) {
                        participantDiv.innerHTML = `
                            <div class="first-name">${displayName.firstName}</div>
                            <div class="last-initial">${displayName.lastInitial}</div>
                        `;
                    } else {
                        participantDiv.innerHTML = `<div class="single-name">${displayName.firstName}</div>`;
                    }
                    
                    bike.appendChild(participantDiv);
                }
            }
        });
    }

    getDisplayName(fullName) {
        const nameParts = fullName.trim().split(' ');
        
        if (nameParts.length >= 2) {
            const firstName = nameParts[0];
            const lastInitial = nameParts[nameParts.length - 1][0];
            return {
                firstName: firstName,
                lastInitial: lastInitial + '.',
                isMultiLine: true
            };
        }
        
        // Single name - just return the first name
        return {
            firstName: nameParts[0],
            lastInitial: '',
            isMultiLine: false
        };
    }

    autoAssignBikes() {
        const unassignedParticipants = this.participants.filter(p => 
            !Object.values(this.bikeAssignments).includes(p.id)
        );

        const availableBikes = [];
        for (let i = 1; i <= 38; i++) {
            if (!this.bikeAssignments[i]) {
                availableBikes.push(i);
            }
        }

        const assignCount = Math.min(unassignedParticipants.length, availableBikes.length);
        
        for (let i = 0; i < assignCount; i++) {
            this.assignParticipantToBike(unassignedParticipants[i].id, availableBikes[i]);
        }

        this.updateParticipantsList();
        this.updateBikeLayout();
        
        this.showMessage(`Auto-assigned ${assignCount} participants to bikes`, 'success');
    }

    clearAllAssignments() {
        if (confirm('Are you sure you want to clear all bike assignments?')) {
            this.bikeAssignments = {};
            this.participants.forEach(p => p.bikeNumber = null);
            this.updateParticipantsList();
            this.updateBikeLayout();
            this.showMessage('All assignments cleared', 'success');
        }
    }

    printLayout() {
        // Hide elements that shouldn't be printed
        const elementsToHide = [
            '.upload-section',
            '.participants-panel',
            '.layout-actions'
        ];

        elementsToHide.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => el.style.display = 'none');
        });

        // Add print-specific class for additional styling if needed
        document.body.classList.add('printing');

        // Print with landscape orientation
        setTimeout(() => {
            window.print();
            
            // Restore after print dialog
            setTimeout(() => {
                document.body.classList.remove('printing');
                
                // Restore hidden elements
                elementsToHide.forEach(selector => {
                    const elements = document.querySelectorAll(selector);
                    elements.forEach(el => el.style.display = '');
                });
            }, 100);
        }, 100);
    }

    saveLayout() {
        const layoutData = {
            participants: this.participants,
            bikeAssignments: this.bikeAssignments,
            classInfo: {
                time: document.getElementById('class-time').textContent,
                instructor: document.getElementById('instructor').textContent
            },
            timestamp: new Date().toISOString()
        };

        localStorage.setItem('treadBikeLayout', JSON.stringify(layoutData));
        this.showMessage('Layout saved successfully!', 'success');
    }

    loadSavedData() {
        const savedData = localStorage.getItem('treadBikeLayout');
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                this.participants = data.participants || [];
                this.bikeAssignments = data.bikeAssignments || {};
                
                if (data.classInfo) {
                    if (data.classInfo.time) {
                        document.getElementById('class-time').textContent = data.classInfo.time;
                    }
                    if (data.classInfo.instructor) {
                        document.getElementById('instructor').textContent = data.classInfo.instructor;
                    }
                }

                this.updateParticipantsList();
                this.updateBikeLayout();
            } catch (error) {
                console.error('Error loading saved data:', error);
            }
        }
    }

    showMessage(message, type = 'info') {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.success-message, .error-message, .info-message');
        existingMessages.forEach(msg => msg.remove());

        const messageDiv = document.createElement('div');
        messageDiv.className = type === 'success' ? 'success-message' : 
                             type === 'error' ? 'error-message' : 'info-message';
        messageDiv.textContent = message;

        // Add info message styles if not defined
        if (type === 'info') {
            messageDiv.style.cssText = `
                background-color: #dbeafe;
                color: #1e40af;
                padding: 12px 16px;
                border-radius: 6px;
                margin-bottom: 20px;
                border: 1px solid #93c5fd;
            `;
        }

        const container = document.querySelector('.upload-card');
        container.insertBefore(messageDiv, container.firstChild);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.remove();
            }
        }, 5000);
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TreadBikeAssignment();
});
