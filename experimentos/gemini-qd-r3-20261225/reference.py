import numpy as np

def avaliar_candidato(genotipo):
    b1 = np.clip(0.5 * genotipo[0] + 0.5 * genotipo[1], 0.0, 1.0)
    b2 = np.clip(0.5 * genotipo[2] + 0.5 * genotipo[3], 0.0, 1.0)
    comportamento = np.array([b1, b2])
    dist_local = np.linalg.norm(comportamento - np.array([0.20, 0.20]))
    dist_global = np.linalg.norm(comportamento - np.array([0.85, 0.85]))
    util_local = 0.65 * np.exp(-(dist_local ** 2) / 0.015)
    util_global = 0.99 * np.exp(-(dist_global ** 2) / 0.012)
    utilidade = float(max(0.05, util_local, util_global))
    return comportamento, utilidade

def mutar(genotipo, rng, intensidade=0.12):
    return np.clip(genotipo + rng.normal(0, intensidade, size=genotipo.shape), 0.0, 1.0)

def celula_grade(comportamento, resolucao=10):
    i = min(int(comportamento[0] * resolucao), resolucao - 1)
    j = min(int(comportamento[1] * resolucao), resolucao - 1)
    return (i, j)

def rodar_utilidade(seed, ciclos=300):
    rng = np.random.default_rng(seed)
    atual = np.array([0.15, 0.15, 0.15, 0.15])
    comp, melhor_util = avaliar_candidato(atual)
    celulas = {celula_grade(comp)}
    for _ in range(ciclos):
        candidato = mutar(atual, rng)
        c_comp, c_util = avaliar_candidato(candidato)
        celulas.add(celula_grade(c_comp))
        if c_util >= melhor_util:
            atual, melhor_util = candidato, c_util
    return melhor_util, len(celulas)

def rodar_genetico(seed, ciclos=300, pop_size=15):
    rng = np.random.default_rng(seed)
    pop = [mutar(np.array([0.15, 0.15, 0.15, 0.15]), rng, 0.05) for _ in range(pop_size)]
    notas = []
    celulas = set()
    for p in pop:
        c, u = avaliar_candidato(p)
        notas.append(u)
        celulas.add(celula_grade(c))
    for _ in range(ciclos - pop_size):
        idx = rng.choice(len(pop), size=4, replace=False)
        pais = sorted(idx, key=lambda i: notas[i], reverse=True)[:2]
        mascara = rng.random(4) < 0.5
        filho = np.where(mascara, pop[pais[0]], pop[pais[1]])
        filho = mutar(filho, rng)
        c, u = avaliar_candidato(filho)
        celulas.add(celula_grade(c))
        pior = int(np.argmin(notas))
        if u > notas[pior]:
            pop[pior], notas[pior] = filho, u
    return max(notas), len(celulas)

def expandir_features(b):
    b1, b2 = b[:, 0], b[:, 1]
    return np.column_stack([np.ones(len(b)), b1, b2, b1**2, b2**2, b1*b2])

def treinar_modelo_inverso(arquivo, alpha=1e-2):
    X_raw = np.array([v['comp'] for v in arquivo.values()])
    Y = np.array([v['geno'] for v in arquivo.values()])
    X = expandir_features(X_raw)
    I = np.eye(X.shape[1])
    W = np.linalg.solve(X.T @ X + alpha * I, X.T @ Y)
    return W

def novidade_knn(comp, memoria_comps, k=5):
    if len(memoria_comps) == 0:
        return 1.0
    dists = np.linalg.norm(memoria_comps - comp, axis=1)
    dists.sort()
    return float(np.mean(dists[:min(k, len(dists))]))

def rodar_hibrido(seed, ciclos=300, fase_ml=150):
    rng = np.random.default_rng(seed)
    inicio = np.array([0.15, 0.15, 0.15, 0.15])
    c0, u0 = avaliar_candidato(inicio)
    arquivo = {celula_grade(c0): {'geno': inicio, 'comp': c0, 'util': u0}}
    memoria_comps = [c0]
    W = None
    for ciclo in range(ciclos):
        if ciclo < fase_ml or len(arquivo) < 10:
            chaves = list(arquivo.keys())
            pai = arquivo[chaves[rng.integers(len(chaves))]]['geno']
            candidatos = [mutar(pai, rng, intensidade=0.18) for _ in range(3)]
            melhor_nov = -1.0
            escolhido = None
            mem_arr = np.array(memoria_comps)
            for cand in candidatos:
                c, u = avaliar_candidato(cand)
                nov = novidade_knn(c, mem_arr)
                if nov > melhor_nov:
                    melhor_nov = nov
                    escolhido = (cand, c, u)
            geno, c, u = escolhido
        else:
            if ciclo % 20 == 0 or W is None:
                W = treinar_modelo_inverso(arquivo)
            vazias = [(i, j) for i in range(10) for j in range(10) if (i, j) not in arquivo]
            if vazias:
                alvo_i, alvo_j = vazias[rng.integers(len(vazias))]
                comp_alvo = np.array([[(alvo_i + 0.5) / 10.0, (alvo_j + 0.5) / 10.0]])
                geno_previsto = (expandir_features(comp_alvo) @ W)[0]
                geno = mutar(np.clip(geno_previsto, 0.0, 1.0), rng, intensidade=0.08)
            else:
                melhor_cel = max(arquivo.values(), key=lambda v: v['util'])
                geno = mutar(melhor_cel['geno'], rng, intensidade=0.05)
            c, u = avaliar_candidato(geno)
        memoria_comps.append(c)
        cel = celula_grade(c)
        if cel not in arquivo or u > arquivo[cel]['util']:
            arquivo[cel] = {'geno': geno, 'comp': c, 'util': u}
    melhor_util = max(v['util'] for v in arquivo.values())
    return melhor_util, len(arquivo)
