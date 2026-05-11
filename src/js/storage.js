// src/js/storage.js

const StorageHelper = {
    KEYS: {
        GEMINI_API_KEY: 'ghm_gemini_api_key',
        HISTORY: 'ghm_history'
    },

    // API Key
    saveApiKey(key) {
        localStorage.setItem(this.KEYS.GEMINI_API_KEY, key);
    },

    getApiKey() {
        return localStorage.getItem(this.KEYS.GEMINI_API_KEY);
    },

    // History
    getHistory() {
        const history = localStorage.getItem(this.KEYS.HISTORY);
        return history ? JSON.parse(history) : [];
    },

    saveHistoryItem(datosPaciente, reporteMarkdown) {
        const history = this.getHistory();

        // Anonymize and extract data
        let rangoEdad = "Desconocido";
        if (datosPaciente.edad !== null) {
            const e = datosPaciente.edad;
            if (e <= 5) rangoEdad = "0-5 años";
            else if (e <= 18) rangoEdad = "6-18 años";
            else if (e <= 39) rangoEdad = "19-39 años";
            else if (e <= 59) rangoEdad = "40-59 años";
            else if (e <= 79) rangoEdad = "60-79 años";
            else rangoEdad = "80+ años";
        }

        const sexo = datosPaciente.sexo === 'M' ? 'Femenino' : (datosPaciente.sexo === 'H' ? 'Masculino' : 'Desconocido');

        // Extract CIE-10 and main diagnosis using simple Regex from the markdown output
        let patologia = "Patología no detectada";
        const cie10Match = reporteMarkdown.match(/Impresión Diagnóstica Principal:\s*(?:\[([^\]]+)\]|([^\n]+))/i);
        if (cie10Match) {
            patologia = cie10Match[1] || cie10Match[2];
            // Clean up Markdown bold/italic characters if present
            patologia = patologia.replace(/[*_]/g, '').trim();
        }

        const historyItem = {
            id: Date.now(),
            fecha: new Date().toLocaleString(),
            rangoEdad,
            sexo,
            patologia,
            reporte: reporteMarkdown
        };

        history.unshift(historyItem); // Add to beginning
        localStorage.setItem(this.KEYS.HISTORY, JSON.stringify(history));

        return historyItem;
    },

    clearHistory() {
        localStorage.removeItem(this.KEYS.HISTORY);
    }
};

window.StorageHelper = StorageHelper;