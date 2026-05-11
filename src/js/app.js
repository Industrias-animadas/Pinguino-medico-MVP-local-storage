// src/js/app.js

document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const apiKeyInput = document.getElementById('gemini-api-key');
    const saveApiKeyBtn = document.getElementById('save-api-key');
    const apiKeyStatus = document.getElementById('api-key-status');

    const procesarBtn = document.getElementById('procesar-btn');
    const loadingIndicator = document.getElementById('loading-indicator');
    const outputSection = document.getElementById('output-section');
    const reporteMarkdown = document.getElementById('reporte-markdown');

    const historyList = document.getElementById('history-list');
    const clearHistoryBtn = document.getElementById('clear-history');

    // Initialize UI
    function init() {
        // Load API Key
        const savedKey = window.StorageHelper.getApiKey();
        if (savedKey) {
            apiKeyInput.value = savedKey;
            apiKeyStatus.textContent = "API Key cargada.";
            apiKeyStatus.style.color = "green";
        }

        // Load History
        renderHistory();
    }

    // Save API Key Event
    saveApiKeyBtn.addEventListener('click', () => {
        const key = apiKeyInput.value.trim();
        if (key) {
            window.StorageHelper.saveApiKey(key);
            apiKeyStatus.textContent = "API Key guardada exitosamente.";
            apiKeyStatus.style.color = "green";
        } else {
            apiKeyStatus.textContent = "Por favor ingresa una clave válida.";
            apiKeyStatus.style.color = "red";
        }
    });

    // Process Medical Case Event
    procesarBtn.addEventListener('click', async () => {
        const apiKey = window.StorageHelper.getApiKey();
        if (!apiKey) {
            alert("Debes configurar la API Key de Google Gemini antes de procesar.");
            return;
        }

        // Gather Input Data
        const datosPaciente = {
            edad: parseFloat(document.getElementById('edad').value) || null,
            sexo: document.getElementById('sexo').value || null,
            peso: parseFloat(document.getElementById('peso').value) || null,
            talla: parseFloat(document.getElementById('talla').value) || null,
            creatinina: parseFloat(document.getElementById('creatinina').value) || null,
            tas: parseFloat(document.getElementById('tas').value) || null,
            col_total: parseFloat(document.getElementById('col_total').value) || null,
            hdl: parseFloat(document.getElementById('hdl').value) || null,
            ldl: parseFloat(document.getElementById('ldl').value) || null,
            fumador: document.getElementById('fumador').checked,
            diabetes: document.getElementById('diabetes').checked,
            enf_renal: document.getElementById('enf_renal').checked,
            evento_cv: document.getElementById('evento_cv').checked,
            sintomasTiroides: Array.from(document.querySelectorAll('.sintoma-tiroides:checked')).map(cb => cb.value),
            riesgosTiroides: Array.from(document.querySelectorAll('.riesgo-tiroides:checked')).map(cb => cb.value)
        };

        const notasClinicas = document.getElementById('notas-clinicas').value.trim();

        if (!notasClinicas && !datosPaciente.edad) {
            alert("Por favor ingresa notas clínicas o datos del paciente para procesar.");
            return;
        }

        // 1. Run JS Calculators
        const resultadosCalculadoras = window.Calculators.correrTodas(datosPaciente);

        // UI Updates
        procesarBtn.disabled = true;
        loadingIndicator.classList.remove('hidden');
        outputSection.classList.add('hidden');

        try {
            // 2. Call Gemini API
            const finalReportText = await window.GeminiAPI.procesarTexto(apiKey, notasClinicas, resultadosCalculadoras);

            // 3. Parse Markdown and Render
            // We format section headers based on the '@' in the system prompt to make them look nicer
            let formattedText = finalReportText.replace(/====(.*?)====@?/g, '## $1');

            // Render via marked.js
            reporteMarkdown.innerHTML = marked.parse(formattedText);

            // Show Output
            outputSection.classList.remove('hidden');

            // 4. Save to History (Anonymized)
            window.StorageHelper.saveHistoryItem(datosPaciente, finalReportText);
            renderHistory();

            // Scroll to results
            outputSection.scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            alert("Ocurrió un error: " + error.message);
        } finally {
            procesarBtn.disabled = false;
            loadingIndicator.classList.add('hidden');
        }
    });

    // History rendering
    function renderHistory() {
        const history = window.StorageHelper.getHistory();
        historyList.innerHTML = '';

        if (history.length === 0) {
            historyList.innerHTML = '<li>No hay consultas previas.</li>';
            return;
        }

        history.forEach(item => {
            const li = document.createElement('li');
            li.innerHTML = `
                <strong>${item.fecha}</strong>
                ${item.patologia} <br>
                <small>${item.sexo}, ${item.rangoEdad}</small>
            `;
            li.addEventListener('click', () => {
                let formattedText = item.reporte.replace(/====(.*?)====@?/g, '## $1');
                reporteMarkdown.innerHTML = marked.parse(formattedText);
                outputSection.classList.remove('hidden');
                outputSection.scrollIntoView({ behavior: 'smooth' });
            });
            historyList.appendChild(li);
        });
    }

    clearHistoryBtn.addEventListener('click', () => {
        if (confirm("¿Estás seguro de borrar el historial?")) {
            window.StorageHelper.clearHistory();
            renderHistory();
        }
    });

    // Run init
    init();
});