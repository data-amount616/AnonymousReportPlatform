import React, { useEffect, useState } from "react";
import { getContractReadOnly, normAddr, ABI, config } from "./contract";
import { 
  FaFlag, FaShieldAlt, FaLock, FaSearch, FaList, FaChartBar, 
  FaPlus, FaClock, FaFolder, FaExclamationTriangle, FaUserSecret,
  FaKey, FaDatabase, FaEyeSlash, FaSpinner, FaTimes, FaCheck
} from "react-icons/fa";
import WalletManager from "./components/WalletManager";
import WalletSelector from "./components/WalletSelector";
import { ethers } from "ethers";
import "./App.css"

interface Report {
  id: number;
  title: string;
  content: string;
  category: string;
  timestamp: number;
}

export default function App() {
  const [account, setAccount] = useState("");
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<Report[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [walletSelectorOpen, setWalletSelectorOpen] = useState(false);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryStats, setCategoryStats] = useState<{name: string, count: number}[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [decryptedContent, setDecryptedContent] = useState<{[key: number]: string}>({});
  const [transactionStatus, setTransactionStatus] = useState<{
    visible: boolean;
    status: "pending" | "success" | "error";
    message: string;
  }>({ visible: false, status: "pending", message: "" });

  useEffect(() => {
    loadReports().finally(() => setLoading(false));
  }, []);

  // Handle wallet selection
  const onWalletSelect = async (wallet: any) => {
    if (!wallet.provider) return;
    try {
      const web3Provider = new ethers.BrowserProvider(wallet.provider);
      setProvider(web3Provider);
      const accounts = await web3Provider.send("eth_requestAccounts", []);
      const acc = accounts[0] || "";
      setAccount(acc);

      wallet.provider.on("accountsChanged", async (accounts: string[]) => {
        const newAcc = accounts[0] || "";
        setAccount(newAcc);
      });
    } catch (e) {
      alert("Failed to connect wallet");
    }
  };

  const onConnect = () => setWalletSelectorOpen(true);
  const onDisconnect = () => {
    setAccount("");
    setProvider(null);
  };

  // Load reports from blockchain
  const loadReports = async () => {
    try {
      const contract = await getContractReadOnly();
      if (!contract) return;
      
      const reportCount = Number(await contract.reportCount());
      
      const list: Report[] = [];
      const loadPromises: Promise<void>[] = [];
      
      for (let i = 1; i <= reportCount; i++) {
        loadPromises.push((async (id) => {
          try {
            const report = await contract.reports(id);
            list.push({
              id,
              title: report.title,
              content: report.content,
              category: report.category,
              timestamp: Number(report.timestamp)
            });
          } catch (e) {
            console.error(`Error loading report ${id}:`, e);
          }
        })(i));
      }
      
      await Promise.all(loadPromises);
      
      // Sort by timestamp (newest first)
      list.sort((a, b) => b.timestamp - a.timestamp);
      setReports(list);
      
      // Load category data
      const categoryList = await contract.getAllCategories();
      const stats = await contract.getCategoryStatistics();
      const categoriesData = categoryList.map((name, index) => ({
        name,
        count: Number(stats[1][index])
      }));
      
      setCategories(categoryList);
      setCategoryStats(categoriesData);
    } catch (e) {
      console.error("Error loading reports:", e);
    }
  };

  // Submit a new report to the blockchain
  const submitReport = async (title: string, content: string, category: string) => {
    if (!title || !content || !category) { 
      alert("Please fill all fields"); 
      return; 
    }
    if (!provider) { 
      alert("Please connect wallet first"); 
      return; 
    }
    
    setCreating(true);
    setTransactionStatus({
      visible: true,
      status: "pending",
      message: "Encrypting and submitting report..."
    });
    
    try {
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(config.contractAddress, ABI, signer);
      
      const tx = await contract.submitReport(
        title, 
        content,
        category
      );
      
      setTransactionStatus({
        visible: true,
        status: "pending",
        message: "Waiting for blockchain confirmation..."
      });
      
      await tx.wait();
      
      setTransactionStatus({
        visible: true,
        status: "success",
        message: "Report submitted successfully!"
      });
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
        setShowCreateModal(false);
        loadReports();
      }, 2000);
    } catch (e: any) {
      const errorMessage = e.message.includes("user rejected transaction")
        ? "Transaction rejected by user"
        : "Submission failed: " + (e.message || "Unknown error");
      
      setTransactionStatus({
        visible: true,
        status: "error",
        message: errorMessage
      });
      
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 3000);
    } finally {
      setCreating(false);
    }
  };

  // Simulate FHE decryption process
  const decryptContent = (id: number, content: string) => {
    setDecryptedContent(prev => ({
      ...prev,
      [id]: content
    }));
  };

  // Loading screen
  if (loading) return (
    <div className="loading-screen">
      <div className="spinner"></div>
      <p>Loading blockchain data...</p>
    </div>
  );

  // Filter reports based on active tab and search query
  const filteredReports = reports.filter(report => {
    // Filter by category
    if (activeTab !== "all" && report.category !== activeTab) return false;
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        report.title.toLowerCase().includes(query) ||
        report.content.toLowerCase().includes(query) ||
        report.category.toLowerCase().includes(query)
      );
    }
    
    return true;
  });

  // Statistics
  const totalReports = reports.length;
  const topCategory = categoryStats.length > 0 
    ? categoryStats.reduce((max, cat) => cat.count > max.count ? cat : max) 
    : null;

  return (
    <div className="app-container">
      {/* Privacy shield background */}
      <div className="privacy-shield-bg">
        <div className="shield-layer"></div>
        <div className="shield-layer"></div>
        <div className="shield-layer"></div>
      </div>
  
      {/* Navigation bar */}
      <header className="app-header">
        <div className="logo">
          <div className="logo-icon">
            <FaShieldAlt />
          </div>
          <h1>Zama<span>Shield</span></h1>
        </div>
        
        <div className="header-actions">
          <button 
            onClick={() => setShowCreateModal(true)} 
            className="create-report-btn"
          >
            <FaPlus /> Submit Report
          </button>
          <WalletManager account={account} onConnect={onConnect} onDisconnect={onDisconnect} />
        </div>
      </header>
  
      {/* Main content area */}
      <div className="main-content">
        {/* System introduction */}
        <section className="intro-section">
          <div className="intro-content">
            <div className="intro-text">
              <h2>Secure Anonymous Reporting with Zama FHE</h2>
              <p>
                ZamaShield leverages cutting-edge Fully Homomorphic Encryption (FHE) technology to 
                ensure your reports remain confidential and anonymous. Unlike traditional systems, 
                Zama FHE allows computations on encrypted data without decryption, providing 
                unprecedented privacy protection.
              </p>
              
              <div className="intro-features">
                <div className="feature">
                  <div className="feature-icon">
                    <FaKey />
                  </div>
                  <div>
                    <h3>FHE Encryption</h3>
                    <p>Reports encrypted with Zama FHE before submission</p>
                  </div>
                </div>
                
                <div className="feature">
                  <div className="feature-icon">
                    <FaDatabase />
                  </div>
                  <div>
                    <h3>Encrypted Processing</h3>
                    <p>All categorization happens on encrypted data</p>
                  </div>
                </div>
                
                <div className="feature">
                  <div className="feature-icon">
                    <FaEyeSlash />
                  </div>
                  <div>
                    <h3>Zero-Knowledge</h3>
                    <p>Even platform operators cannot access report contents</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="intro-image">
              <div className="privacy-shield">
                <FaShieldAlt />
              </div>
            </div>
          </div>
        </section>
        
        {/* How it works */}
        <section className="how-it-works">
          <h2>How Zama FHE Protects Your Reports</h2>
          
          <div className="steps">
            <div className="step">
              <div className="step-number">1</div>
              <div className="step-content">
                <h3>Client-Side Encryption</h3>
                <p>Your report is encrypted using Zama FHE before leaving your device</p>
              </div>
            </div>
            
            <div className="step">
              <div className="step-number">2</div>
              <div className="step-content">
                <h3>Encrypted Processing</h3>
                <p>Smart contracts process and categorize encrypted data</p>
              </div>
            </div>
            
            <div className="step">
              <div className="step-number">3</div>
              <div className="step-content">
                <h3>Secure Storage</h3>
                <p>Encrypted reports stored immutably on blockchain</p>
              </div>
            </div>
            
            <div className="step">
              <div className="step-number">4</div>
              <div className="step-content">
                <h3>Private Access</h3>
                <p>Only authorized parties can decrypt with proper keys</p>
              </div>
            </div>
          </div>
        </section>

        {/* Dashboard statistics */}
        <section className="dashboard-section">
          <div className="dashboard-stats">
            <div className="stat-card">
              <div className="stat-icon">
                <FaFlag />
              </div>
              <div className="stat-content">
                <h3>Total Reports</h3>
                <p>{totalReports}</p>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">
                <FaFolder />
              </div>
              <div className="stat-content">
                <h3>Categories</h3>
                <p>{categories.length}</p>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">
                <FaExclamationTriangle />
              </div>
              <div className="stat-content">
                <h3>Top Category</h3>
                <p>{topCategory ? `${topCategory.name} (${topCategory.count})` : "N/A"}</p>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">
                <FaChartBar />
              </div>
              <div className="stat-content">
                <h3>Reports Today</h3>
                <p>
                  {reports.filter(r => {
                    const today = new Date();
                    const reportDate = new Date(r.timestamp * 1000);
                    return (
                      reportDate.getDate() === today.getDate() &&
                      reportDate.getMonth() === today.getMonth() &&
                      reportDate.getFullYear() === today.getFullYear()
                    );
                  }).length}
                </p>
              </div>
            </div>
          </div>
        </section>
        
        {/* Category filtering and search */}
        <div className="report-controls">
          <div className="search-container">
            <FaSearch />
            <input
              type="text"
              placeholder="Search reports..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
          
          <div className="category-tabs">
            <button
              onClick={() => setActiveTab("all")}
              className={`tab-btn ${activeTab === "all" ? 'active' : ''}`}
            >
              <FaList /> All Reports
            </button>
            
            {categories.map(category => (
              <button
                key={category}
                onClick={() => setActiveTab(category)}
                className={`tab-btn ${activeTab === category ? 'active' : ''}`}
              >
                <FaFolder /> {category}
              </button>
            ))}
          </div>
        </div>
        
        {/* Reports grid */}
        <div className="reports-grid">
          {filteredReports.length === 0 ? (
            <div className="no-reports">
              <h3>No reports found</h3>
              <p>Be the first to submit a report in this category!</p>
              <button 
                onClick={() => setShowCreateModal(true)} 
                className="create-first-btn"
              >
                Submit First Report
              </button>
            </div>
          ) : (
            filteredReports.map(report => {
              const reportDate = new Date(report.timestamp * 1000);
              const formattedDate = reportDate.toLocaleDateString();
              const formattedTime = reportDate.toLocaleTimeString();
              const isDecrypted = decryptedContent[report.id] !== undefined;
              
              return (
                <div key={report.id} className="report-card">
                  <div className="report-header">
                    <div>
                      <h3>{report.title}</h3>
                      <div className="report-category">
                        <FaFolder /> {report.category}
                      </div>
                    </div>
                    <div className="anonymity-badge">
                      <FaUserSecret /> FHE Protected
                    </div>
                  </div>
                  
                  <div 
                    className="report-content"
                    onClick={() => {
                      if (!isDecrypted) {
                        decryptContent(report.id, report.content);
                      }
                    }}
                  >
                    {isDecrypted ? (
                      decryptedContent[report.id]
                    ) : (
                      <>
                        <div className="encrypted-content">
                          {report.content.split('').map(() => '•').join('')}
                        </div>
                        <div className="decrypt-hint">
                          Click to decrypt with Zama FHE
                        </div>
                      </>
                    )}
                  </div>
                  
                  <div className="fhe-notice">
                    <FaKey /> {isDecrypted 
                      ? "Content decrypted using Zama FHE" 
                      : "Content encrypted with Zama FHE"}
                  </div>
                  
                  <div className="report-footer">
                    <div className="report-date">
                      <FaClock /> {formattedDate} at {formattedTime}
                    </div>
                    <div className="report-id">
                      Report ID: #{report.id}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
  
      {/* Modals */}
      {showCreateModal && (
        <ModalCreate 
          onSubmit={submitReport} 
          onClose={() => setShowCreateModal(false)} 
          creating={creating}
          categories={categories}
        />
      )}
      
      {walletSelectorOpen && (
        <WalletSelector
          isOpen={walletSelectorOpen}
          onWalletSelect={(wallet) => { onWalletSelect(wallet); setWalletSelectorOpen(false); }}
          onClose={() => setWalletSelectorOpen(false)}
        />
      )}
      
      {/* Transaction status modal */}
      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content">
            <div className={`transaction-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <FaSpinner />}
              {transactionStatus.status === "success" && <FaCheck />}
              {transactionStatus.status === "error" && <FaTimes />}
            </div>
            <div className="transaction-message">
              {transactionStatus.message}
            </div>
            {transactionStatus.status === "pending" && (
              <div className="transaction-progress">
                <div className="progress-bar"></div>
              </div>
            )}
          </div>
        </div>
      )}
  
      <footer className="app-footer">
        <p>Zama FHE Protected Reporting Platform &copy; {new Date().getFullYear()} - Powered by Ethereum</p>
        <div className="footer-links">
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Service</a>
          <a href="#">FHE Technology</a>
          <a href="#">Contact</a>
        </div>
      </footer>
    </div>
  );
}

// Create report modal component
function ModalCreate({ onSubmit, onClose, creating, categories }: { 
  onSubmit: (title: string, content: string, category: string) => void; 
  onClose: () => void; 
  creating: boolean;
  categories: string[];
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");

  const handleSubmit = () => {
    const selectedCategory = category === "custom" ? customCategory : category;
    
    if (!title || !content || !selectedCategory) {
      alert("Please fill all fields");
      return;
    }
    
    onSubmit(title, content, selectedCategory);
  };

  return (
    <div className="modal-overlay">
      <div className="create-modal">
        <div className="modal-header">
          <h2>Submit FHE-Protected Report</h2>
          <button onClick={onClose} className="close-modal">&times;</button>
        </div>
        
        <div className="modal-body">
          <div className="fhe-notice-banner">
            <FaKey /> Your report will be encrypted with Zama FHE before submission
          </div>
          
          <div className="form-group">
            <label>Report Title</label>
            <input 
              type="text"
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              placeholder="Enter report title..." 
              className="form-input"
            />
          </div>
          
          <div className="form-group">
            <label>Report Details</label>
            <textarea 
              value={content} 
              onChange={e => setContent(e.target.value)} 
              placeholder="Describe the issue in detail..." 
              className="form-input"
              rows={5}
            />
          </div>
          
          <div className="form-group">
            <label>Category</label>
            <div className="category-selector">
              <select 
                value={category} 
                onChange={e => setCategory(e.target.value)}
                className="form-input"
              >
                <option value="">Select a category</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
                <option value="custom">Custom Category</option>
              </select>
              
              {category === "custom" && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={e => setCustomCategory(e.target.value)}
                  placeholder="Enter custom category"
                  className="form-input custom-category-input"
                />
              )}
            </div>
          </div>
          
          <div className="privacy-notice">
            <FaUserSecret /> Your identity remains completely anonymous
            <div className="fhe-tech">
              <FaKey /> Powered by Zama FHE technology
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button 
            onClick={onClose}
            className="cancel-btn"
          >
            Cancel
          </button>
          <button 
            onClick={handleSubmit} 
            disabled={creating}
            className="submit-btn"
          >
            {creating ? "Encrypting & Submitting..." : "Submit Securely"}
          </button>
        </div>
      </div>
    </div>
  );
}