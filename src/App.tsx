/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Calculator, Building2, Package, ShieldCheck, BrainCircuit, History, Lock, User, LogOut, ArrowRight } from 'lucide-react';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  
  const [activeTab, setActiveTab] = useState('calculo');
  const [produtos, setProdutos] = useState<any[]>([]);
  const [empresas, setEmpresas] = useState<any[]>([]);
  const [resultado, setResultado] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Form states
  const [calcData, setCalcData] = useState({
    produto_id: '',
    empresa_origem_id: '',
    empresa_destino_id: '',
    tipo_operacao: 'saida'
  });

  const [ncmDesc, setNcmDesc] = useState('');
  const [ncmSugestao, setNcmSugestao] = useState('');

  useEffect(() => {
    const savedAuth = localStorage.getItem('unity_tax_auth');
    if (savedAuth === 'true') {
      setIsLoggedIn(true);
      fetchData();
    }
  }, []);

  const fetchData = async () => {
    try {
      const [prodRes, empRes] = await Promise.all([
        fetch('/api/produtos'),
        fetch('/api/empresas')
      ]);
      
      const prods = await prodRes.json();
      const emps = await empRes.json();
      
      setProdutos(Array.isArray(prods) ? prods : []);
      setEmpresas(Array.isArray(emps) ? emps : []);
      
      if (!Array.isArray(prods) || !Array.isArray(emps)) {
        console.error("A API não retornou uma lista válida:", { prods, emps });
      }
    } catch (e) {
      console.error("Erro ao carregar dados iniciais:", e);
      setProdutos([]);
      setEmpresas([]);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginData.email === 'suporte@unityautomacoes.com.br' && loginData.password === '200616') {
      setIsLoggedIn(true);
      localStorage.setItem('unity_tax_auth', 'true');
      setLoginError('');
      fetchData();
    } else {
      setLoginError('Credenciais inválidas. Verifique e tente novamente.');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('unity_tax_auth');
  };

  const handleCalcular = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/calcular-imposto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(calcData)
      });
      setResultado(await res.json());
    } catch (e) {
      alert("Erro ao calcular impostos");
    } finally {
      setLoading(false);
    }
  };

  const handleSugerirNCM = async () => {
    if (!ncmDesc) return;
    setLoading(true);
    try {
      const res = await fetch('/api/sugerir-ncm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ descricao: ncmDesc })
      });
      const data = await res.json();
      setNcmSugestao(data.sugestao);
    } catch (e) {
      alert("Erro ao consultar IA");
    } finally {
      setLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md">
          {/* Logo/Brand */}
          <div className="text-center mb-8">
            <div className="inline-flex bg-blue-600 p-4 rounded-2xl text-white shadow-lg shadow-blue-900/20 mb-4">
              <ShieldCheck size={40} />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Unity Tax Manager</h1>
            <p className="text-slate-400 text-sm">Acesse o painel administrativo</p>
          </div>

          {/* Login Card */}
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl">
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2 tracking-widest">E-mail de Acesso</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input 
                    type="email" 
                    required
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="exemplo@unity.com"
                    value={loginData.email}
                    onChange={e => setLoginData({...loginData, email: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2 tracking-widest">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input 
                    type="password" 
                    required
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    placeholder="••••••••"
                    value={loginData.password}
                    onChange={e => setLoginData({...loginData, password: e.target.value})}
                  />
                </div>
              </div>

              {loginError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded-lg text-center font-medium">
                  {loginError}
                </div>
              )}

              <button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 group shadow-lg shadow-blue-900/20"
              >
                ENTRAR NO SISTEMA
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          </div>

          <p className="text-center mt-8 text-slate-600 text-xs uppercase tracking-widest font-bold">
            &copy; 2026 Unity Automações
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Unity Tax Manager</h1>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Gestão Fiscal Inteligente</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <nav className="flex gap-1">
            {[
              { id: 'calculo', icon: Calculator, label: 'Cálculo' },
              { id: 'ia', icon: BrainCircuit, label: 'IA Fiscal' },
              { id: 'cadastros', icon: Package, label: 'Cadastros' },
              { id: 'logs', icon: History, label: 'Auditoria' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </nav>
          
          <div className="h-8 w-[1px] bg-slate-200"></div>
          
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 text-slate-400 hover:text-red-500 transition-colors text-sm font-bold uppercase tracking-wider"
          >
            <LogOut size={18} />
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-8">
        {activeTab === 'calculo' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Calculator className="text-blue-600" size={20} />
                Simulador de Impostos
              </h2>
              <form onSubmit={handleCalcular} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Produto</label>
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    value={calcData.produto_id}
                    onChange={e => setCalcData({...calcData, produto_id: e.target.value})}
                    required
                  >
                    <option value="">Selecione um produto</option>
                    {produtos.map(p => <option key={p.id} value={p.id}>{p.nome} (NCM: {p.ncm})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Origem (Vendedor)</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                      value={calcData.empresa_origem_id}
                      onChange={e => setCalcData({...calcData, empresa_origem_id: e.target.value})}
                      required
                    >
                      <option value="">Selecione</option>
                      {empresas.map(e => <option key={e.id} value={e.id}>{e.razao_social} ({e.uf})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Destino (Comprador)</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                      value={calcData.empresa_destino_id}
                      onChange={e => setCalcData({...calcData, empresa_destino_id: e.target.value})}
                      required
                    >
                      <option value="">Selecione</option>
                      {empresas.map(e => <option key={e.id} value={e.id}>{e.razao_social} ({e.uf})</option>)}
                    </select>
                  </div>
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Calculando...' : 'CALCULAR IMPOSTOS'}
                </button>
              </form>
            </div>

            {/* Result */}
            <div className="bg-slate-900 text-slate-300 p-6 rounded-xl shadow-lg font-mono text-sm overflow-auto max-h-[600px]">
              <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-2">
                <span className="text-blue-400 font-bold uppercase tracking-widest text-xs">Resultado do Cálculo</span>
                <span className="text-slate-500 text-xs">v1.0.4</span>
              </div>
              {resultado ? (
                <pre className="whitespace-pre-wrap">{JSON.stringify(resultado, null, 2)}</pre>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-600 italic">
                  Aguardando parâmetros para processamento...
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ia' && (
          <div className="space-y-8">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <BrainCircuit className="text-purple-600" size={20} />
                Classificador Fiscal IA
              </h2>
              <div className="flex gap-4">
                <input 
                  type="text" 
                  placeholder="Descreva o produto (ex: Camiseta de algodão com estampa)"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-purple-500 outline-none"
                  value={ncmDesc}
                  onChange={e => setNcmDesc(e.target.value)}
                />
                <button 
                  onClick={handleSugerirNCM}
                  disabled={loading}
                  className="bg-purple-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  SUGERIR NCM
                </button>
              </div>
              {ncmSugestao && (
                <div className="mt-6 p-4 bg-purple-50 border border-purple-100 rounded-lg text-purple-900">
                  <h3 className="font-bold text-sm uppercase mb-2">Sugestão da IA:</h3>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{ncmSugestao}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'cadastros' && (
          <div className="text-center py-20 text-slate-400 italic">
            Módulo de cadastros avançados em desenvolvimento...
          </div>
        )}
      </main>
    </div>
  );
}
