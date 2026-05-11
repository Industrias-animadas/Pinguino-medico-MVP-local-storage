// src/js/calculators.js

const Calculators = {
    // IMC Calculator
    calcularIMC(peso, talla_cm, edad) {
        if (!peso || !talla_cm || !edad) return null;

        const talla_m = talla_cm / 100;
        const imc = parseFloat((peso / (talla_m ** 2)).toFixed(2));
        const esAdulto = edad >= 19;

        let estado = "";
        let emoji = "";

        if (esAdulto) {
            if (imc < 18.5) { estado = "Desnutrición"; emoji = "🔴"; }
            else if (imc <= 24.9) { estado = "Normopeso"; emoji = "🟢"; }
            else if (imc <= 29.9) { estado = "Sobrepeso"; emoji = "🟡"; }
            else { estado = "Obesidad"; emoji = "🔴"; }
        } else {
            estado = "Pediátrico (Requiere correlación con Curvas OMS)"; emoji = "⚠️";
        }

        return `
### 🐍 CÁLCULO VERIFICADO (IMC)
| Parámetro | Valor |
| :--- | :--- |
| **IMC (Exacto)** | \`${imc} kg/m²\` |
| **Interpretación** | \`${estado}\` |
| **Estado** | \`${emoji}\` |
`;
    },

    // Renal Calculator (eGFR)
    calcularRenal(creatinina, edad, sexo, talla_cm) {
        if (!creatinina || !edad || !sexo) return null;

        let egfr = 0;
        let formula = "";
        let advertencia = "";

        if (edad < 18) {
            if (talla_cm) {
                egfr = 0.413 * (talla_cm / creatinina);
                formula = "Bedside Schwartz (Pediátrica)";
            } else {
                return "⚠️ **Cálculo Renal**: Faltan datos (Se requiere Talla para fórmula pediátrica).";
            }
        } else {
            // CKD-EPI 2021 (Adults)
            const kappa = sexo === 'M' ? 0.7 : 0.9;
            const alpha = sexo === 'M' ? -0.241 : -0.302;
            const factor_sexo = sexo === 'M' ? 1.012 : 1;

            egfr = 142 * Math.pow(Math.min(creatinina/kappa, 1), alpha) *
                   Math.pow(Math.max(creatinina/kappa, 1), -1.200) *
                   Math.pow(0.9938, edad) * factor_sexo;
            formula = "CKD-EPI 2021";
        }

        let estadio = "";
        if (egfr >= 90) estadio = "G1 - Normal/Alto 🟢";
        else if (egfr >= 60) estadio = "G2 - Descenso Leve 🟡";
        else if (egfr >= 45) estadio = "G3a - Descenso Leve-Moderado 🟠";
        else if (egfr >= 30) estadio = "G3b - Descenso Moderado-Grave 🔴";
        else if (egfr >= 15) estadio = "G4 - Descenso Grave 🔴";
        else estadio = "G5 - Fallo Renal 🔴";

        return `
### 🐍 FUNCIÓN RENAL (VERIFICADO)
| Parámetro | Resultado |
| :--- | :--- |
| **Fórmula Usada** | \`${formula}\` |
| **eGFR Calculada** | \`${egfr.toFixed(1)} mL/min/1.73m²\` |
| **Estadio KDIGO** | \`${estadio}\` |
`;
    },

    // Cardiovascular Risk (Framingham 2008 simplified for JS MVP implementation)
    calcularRiesgoCV(edad, sexo, col_total, hdl, tas, fumador, diabetes, enf_renal, evento_cv) {
        if (!edad || !sexo || !col_total || !hdl || !tas) return null;

        // Auto-classification for Secondary Prevention
        if (evento_cv || enf_renal || col_total > 320) { // Using Total Chol >320 as proxy for LDL>190 if LDL not provided
            return this.formatoTablaCV("Prevención Secundaria", "N/A (Criterio Clínico Mayor)", "Riesgo Muy Alto", "🔴", "Paciente ya cursa con evento CV, ERC o hipercolesterolemia severa.");
        }

        if (edad < 30 || edad > 79) {
            return "⚠️ **Riesgo CV**: Edad fuera del rango (30-79 años) para Framingham estándar.";
        }

        // Implementation of Framingham 2008 Risk Score
        let riskScore = 0;
        let riskPercent = 0;

        if (sexo === 'M') { // Mujer
            // Edad
            if (edad >= 30 && edad <= 34) riskScore -= 7;
            else if (edad >= 35 && edad <= 39) riskScore -= 3;
            else if (edad >= 40 && edad <= 44) riskScore += 0;
            else if (edad >= 45 && edad <= 49) riskScore += 3;
            else if (edad >= 50 && edad <= 54) riskScore += 6;
            else if (edad >= 55 && edad <= 59) riskScore += 8;
            else if (edad >= 60 && edad <= 64) riskScore += 10;
            else if (edad >= 65 && edad <= 69) riskScore += 12;
            else if (edad >= 70 && edad <= 74) riskScore += 14;
            else if (edad >= 75) riskScore += 16;

            // Colesterol Total
            if (col_total < 160) riskScore += 0;
            else if (col_total >= 160 && col_total <= 199) riskScore += 4;
            else if (col_total >= 200 && col_total <= 239) riskScore += 8;
            else if (col_total >= 240 && col_total <= 279) riskScore += 11;
            else if (col_total >= 280) riskScore += 13;

            // HDL
            if (hdl >= 60) riskScore -= 1;
            else if (hdl >= 50 && hdl <= 59) riskScore += 0;
            else if (hdl >= 40 && hdl <= 49) riskScore += 1;
            else if (hdl < 40) riskScore += 2;

            // TAS (Not treated for simplicity in MVP)
            if (tas < 120) riskScore += 0;
            else if (tas >= 120 && tas <= 129) riskScore += 1;
            else if (tas >= 130 && tas <= 139) riskScore += 2;
            else if (tas >= 140 && tas <= 159) riskScore += 3;
            else if (tas >= 160) riskScore += 4;

            if (fumador) riskScore += 9;
            if (diabetes) riskScore += 4; // Simplification

            // Calculate percentage
            const womenRiskMap = {
                '<9': '<1%', 9: '1%', 10: '1%', 11: '1.5%', 12: '2%', 13: '2.5%', 14: '3%', 15: '4%', 16: '5%',
                17: '6%', 18: '8%', 19: '11%', 20: '14%', 21: '18%', 22: '22%', 23: '27%'
            };

            if (riskScore < 9) riskPercent = 0.5;
            else if (riskScore > 23) riskPercent = 30;
            else riskPercent = parseFloat(womenRiskMap[riskScore]) || 15; // default fallback

        } else { // Hombre
            // Edad
            if (edad >= 30 && edad <= 34) riskScore -= 0;
            else if (edad >= 35 && edad <= 39) riskScore += 3;
            else if (edad >= 40 && edad <= 44) riskScore += 6;
            else if (edad >= 45 && edad <= 49) riskScore += 8;
            else if (edad >= 50 && edad <= 54) riskScore += 10;
            else if (edad >= 55 && edad <= 59) riskScore += 11;
            else if (edad >= 60 && edad <= 64) riskScore += 12;
            else if (edad >= 65 && edad <= 69) riskScore += 13;
            else if (edad >= 70 && edad <= 74) riskScore += 14;
            else if (edad >= 75) riskScore += 15;

            // Colesterol Total
            if (col_total < 160) riskScore += 0;
            else if (col_total >= 160 && col_total <= 199) riskScore += 3;
            else if (col_total >= 200 && col_total <= 239) riskScore += 5;
            else if (col_total >= 240 && col_total <= 279) riskScore += 6;
            else if (col_total >= 280) riskScore += 8;

            // HDL
            if (hdl >= 60) riskScore -= 1;
            else if (hdl >= 50 && hdl <= 59) riskScore += 0;
            else if (hdl >= 40 && hdl <= 49) riskScore += 1;
            else if (hdl < 40) riskScore += 2;

            // TAS (Not treated)
            if (tas < 120) riskScore += 0;
            else if (tas >= 120 && tas <= 129) riskScore += 0;
            else if (tas >= 130 && tas <= 139) riskScore += 1;
            else if (tas >= 140 && tas <= 159) riskScore += 1;
            else if (tas >= 160) riskScore += 2;

            if (fumador) riskScore += 8;
            if (diabetes) riskScore += 3;

            const menRiskMap = {
                '<0': '<1%', 0: '1%', 1: '1%', 2: '1%', 3: '1%', 4: '1.5%', 5: '2%', 6: '2.5%', 7: '3%', 8: '4%',
                9: '5%', 10: '6%', 11: '8%', 12: '10%', 13: '12%', 14: '16%', 15: '20%', 16: '25%'
            };

            if (riskScore < 0) riskPercent = 0.5;
            else if (riskScore > 16) riskPercent = 30;
            else riskPercent = parseFloat(menRiskMap[riskScore]) || 15;
        }

        let categoria = "";
        let emoji = "";

        if (riskPercent < 5.0) { categoria = "Riesgo Bajo"; emoji = "🟢"; }
        else if (riskPercent < 7.5) { categoria = "Riesgo Limítrofe"; emoji = "🟡"; }
        else if (riskPercent < 20.0) { categoria = "Riesgo Moderado"; emoji = "🟠"; }
        else { categoria = "Riesgo Alto"; emoji = "🔴"; }

        return this.formatoTablaCV("Framingham 2008 (JS Score)", riskPercent.toFixed(1), categoria, emoji, "Cálculo basado en puntajes Framingham.");
    },

    formatoTablaCV(formula, riesgo, categoria, emoji, notas) {
        return `
### 🐍 RIESGO CARDIOVASCULAR A 10 AÑOS
| Parámetro | Resultado |
| :--- | :--- |
| **Fórmula Usada** | \`${formula}\` |
| **Riesgo Calculado** | \`${riesgo} %\` |
| **Clasificación** | \`${categoria}\` ${emoji} |
| **Notas** | \`${notas}\` |
`;
    },

    // Gap Analysis (LDL and BP)
    calcularBrechas(ldl_actual, tas_actual, evento_cv, diabetes, enf_renal) {
        if (!ldl_actual || !tas_actual) return null;

        // Determine Risk Category based on inputs for Goal setting
        let categoria_riesgo = "Bajo";
        if (evento_cv) categoria_riesgo = "Muy Alto";
        else if (diabetes || enf_renal) categoria_riesgo = "Alto";
        else categoria_riesgo = "Moderado"; // Default conservative if not specific

        let meta_ldl = 116;
        if (categoria_riesgo === "Muy Alto") meta_ldl = 55;
        else if (categoria_riesgo === "Alto") meta_ldl = 70;
        else if (categoria_riesgo === "Moderado") meta_ldl = 100;

        let meta_tas = (diabetes || enf_renal) ? 130 : 140;

        // LDL Gap
        let brecha_ldl = ldl_actual - meta_ldl;
        let accion_ldl = "🟢 En meta. Mantener.";
        let str_brecha_ldl = "En meta";

        if (brecha_ldl > 0) {
            let porcentaje_nec = (brecha_ldl / ldl_actual) * 100;
            if (porcentaje_nec > 50) accion_ldl = "🔴 Requiere Estatina Alta Intensidad + Ezetimiba";
            else if (porcentaje_nec > 30) accion_ldl = "🟠 Requiere Estatina Alta Intensidad";
            else accion_ldl = "🟡 Estatina Moderada Intensidad";
            str_brecha_ldl = `${brecha_ldl} mg/dL (${Math.round(porcentaje_nec)}%) 🔻`;
        }

        // TAS Gap
        let brecha_tas = tas_actual - meta_tas;
        let accion_tas = "🟢 En meta";
        let str_brecha_tas = "En meta";

        if (brecha_tas > 0) {
            str_brecha_tas = `${brecha_tas} mmHg 🔻`;
            accion_tas = "🔴 Ajuste antihipertensivo requerido";
        }

        return `
### 📉 ANÁLISIS DE BRECHAS (METAS GPC)
| Parámetro | Valor Actual | Meta (Target) | Brecha | Acción Sugerida |
| :--- | :--- | :--- | :--- | :--- |
| **LDL Colesterol** | \`${ldl_actual}\` | \`<${meta_ldl}\` | \`${str_brecha_ldl}\` | \`${accion_ldl}\` |
| **Presión Sistólica**| \`${tas_actual}\` | \`<${meta_tas}\` | \`${str_brecha_tas}\` | \`${accion_tas}\` |
`;
    },

    // Thyroid Suspicion Score
    calcularTiroides(sintomasSeleccionados, riesgosSeleccionados) {
        if (sintomasSeleccionados.length === 0 && riesgosSeleccionados.length === 0) return null;

        const pesos_hipo = {'Fatiga': 1, 'Aumento de peso inexplicable': 1, 'Intolerancia al frío': 2, 'Piel seca / Cabello quebradizo': 1, 'Estreñimiento': 1, 'Bradicardia': 2, 'Bocio': 2, 'Ánimo depresivo': 1};
        const pesos_hiper = {'Pérdida de peso inexplicable': 2, 'Intolerancia al calor / Sudoración': 2, 'Ansiedad / Irritabilidad': 1, 'Palpitaciones / Taquicardia': 2, 'Temblor fino': 1, 'Diarrea': 1, 'Bocio': 2, 'Exoftalmos': 2};
        const pesos_riesgo = {'Historia Familiar': 1, 'Enf. Autoinmune': 1, 'Uso de fármacos (Amiodarona, Litio)': 1, 'Postparto': 1};

        let score_hipo = 0;
        let score_hiper = 0;

        sintomasSeleccionados.forEach(s => {
            if (pesos_hipo[s]) score_hipo += pesos_hipo[s];
            if (pesos_hiper[s]) score_hiper += pesos_hiper[s];
        });

        riesgosSeleccionados.forEach(r => {
            if (pesos_riesgo[r]) {
                score_hipo += pesos_riesgo[r];
                // Note: System prompt says risks don't apply directly to hiper in this simple model
            }
        });

        const interpretar = (score) => {
            if (score >= 4) return "🔴 Alta Sospecha. Se recomienda solicitar TSH.";
            if (score >= 2) return "🟡 Sospecha Moderada. Considerar TSH.";
            return "🟢 Baja Sospecha. Buscar otras causas.";
        };

        const interp_hipo = interpretar(score_hipo);
        const interp_hiper = interpretar(score_hiper);

        let decision = "Considerar otras causas antes de solicitar perfil tiroideo.";
        if (interp_hipo.includes("🔴") || interp_hiper.includes("🔴")) {
            decision = "Se justifica plenamente solicitar TSH como abordaje inicial.";
        } else if (interp_hipo.includes("🟡") || interp_hiper.includes("🟡")) {
            decision = "La solicitud de TSH es una opción razonable a considerar.";
        }

        return `
### ⚖️ ÍNDICE DE SOSPECHA TIROIDEA
| Disfunción | Puntaje | Interpretación |
| :--- | :--- | :--- |
| **Hipotiroidismo** | \`${score_hipo} puntos\` | \`${interp_hipo}\` |
| **Hipertiroidismo**| \`${score_hiper} puntos\` | \`${interp_hiper}\` |
| **Decisión Integrada**| - | **${decision}** |
`;
    },

    // PyP First Childhood (0-5 years)
    calcularPyP(edad) {
        if (edad === null || edad === undefined || edad > 5) return null;

        let odontologia = edad >= 0.5 ? "| **Consulta Odontológica** | ✅ Sí | Inicia a los 6 meses. Control semestral + Flúor. |" : "| **Consulta Odontológica** | ⚪ No | Aún no ha cumplido los 6 meses. |";
        let auditivo = edad < 1 ? "| **Tamizaje Auditivo** | ✅ Sí | Realizar tamizaje neonatal lo antes posible. |" : "| **Tamizaje Auditivo** | 🟡 Verificar | El tamizaje neonatal ya debe estar realizado. Confirmar. |";

        return `
### ⚕️ PLAN DE INTERVENCIONES PyP (0 a 5 años)
| Actividad | Indicación | Justificación y Frecuencia |
| :--- | :--- | :--- |
| **Crecimiento y Desarrollo (CyD)**| ✅ Sí | Frecuencia según esquema PAI. |
| **Vacunación** | ✅ Sí | Verificar y completar esquema PAI vigente. |
${odontologia}
| **Tamizaje Visual** | ✅ Sí | Valoración al nacimiento, al año y a los 3 años. |
${auditivo}
| **Asesoría Nutricional** | ✅ Sí | Lactancia materna y alimentación complementaria. |

**Paraclínicos de Rutina**: ⚪ No indicados en niños sanos sin hallazgos.
`;
    },

    // Main Run function to gather all results
    correrTodas(datos) {
        const resultados = [];

        // 1. PyP 0-5
        if (datos.edad <= 5) {
            const pyp = this.calcularPyP(datos.edad);
            if (pyp) resultados.push(pyp);
            // Ignore other calculators for 0-5 according to prompt
            return resultados.join("\n");
        }

        // 2. IMC
        const imc = this.calcularIMC(datos.peso, datos.talla, datos.edad);
        if (imc) resultados.push(imc);

        // 3. Renal
        const renal = this.calcularRenal(datos.creatinina, datos.edad, datos.sexo, datos.talla);
        if (renal) resultados.push(renal);

        // 4. Riesgo CV
        const cv = this.calcularRiesgoCV(datos.edad, datos.sexo, datos.col_total, datos.hdl, datos.tas, datos.fumador, datos.diabetes, datos.enf_renal, datos.evento_cv);
        if (cv) resultados.push(cv);

        // 5. Brechas Terapéuticas
        const brechas = this.calcularBrechas(datos.ldl, datos.tas, datos.evento_cv, datos.diabetes, datos.enf_renal);
        if (brechas) resultados.push(brechas);

        // 6. Tiroides
        const tiroides = this.calcularTiroides(datos.sintomasTiroides, datos.riesgosTiroides);
        if (tiroides) resultados.push(tiroides);

        return resultados.join("\n");
    }
};

window.Calculators = Calculators;
