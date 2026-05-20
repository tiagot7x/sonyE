// dof.js - Depth of Field Calculator

/**
 * Calcula a profundidade de campo e características de desfoque.
 * @param {number} focalLength - Distância focal em mm (ex: 85)
 * @param {number} aperture - Abertura (f-number, ex: 1.4)
 * @param {number} distance - Distância do objeto em metros
 * @param {number} coc - Círculo de Confusão em mm (Padrão FF: 0.030)
 * @returns {Object} Objeto com os cálculos em metros
 */
function calculateDoF(focalLength, aperture, distance, coc = 0.030) {
    // Converter distância para mm para os cálculos
    const s = distance * 1000;
    const f = focalLength;
    const N = aperture;

    if (s <= f) {
        return { error: "Distância deve ser maior que a distância focal" };
    }

    // Distância Hiperfocal (H) em mm
    const H = (Math.pow(f, 2) / (N * coc)) + f;

    // Limite Próximo (Near Limit) em mm
    const Dn = (s * (H - f)) / (H + s - 2 * f);

    // Limite Distante (Far Limit) em mm
    let Df = Infinity;
    if (s < H) {
        Df = (s * (H - f)) / (H - s);
    }

    // Profundidade de Campo Total em mm
    const totalDoF = Df === Infinity ? Infinity : Df - Dn;

    // Fator de desfoque de fundo (Blur Circle at Infinity) em mm no sensor
    // Quanto maior, mais "bokeh" (desfocado) o fundo fica no infinito.
    // Fórmula: c_b = (f / N) * (f / (s - f))
    const backgroundBlurInfinity = (f / N) * (f / (s - f));

    return {
        hyperfocalDistance: H / 1000,
        nearLimit: Dn / 1000,
        farLimit: Df / 1000,
        totalDoF: totalDoF / 1000,
        backgroundBlurInfinity: backgroundBlurInfinity, // Tamanho do blur em mm no sensor
    };
}
