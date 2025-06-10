import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';

// 组件导入
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import CreateProject from './pages/CreateProject';
import EditProject from './pages/EditProject';
import ProjectDetail from './pages/ProjectDetail';
import MyProjects from './pages/MyProjects';
import Explore from './pages/Explore';


// Web3 Context
import { Web3Provider } from './contexts/Web3Context';

// 创建 QueryClient 实例
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Web3Provider>
        <Router>
          <div className="min-h-screen bg-gray-50 flex flex-col">
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/create" element={<CreateProject />} />
                <Route path="/project/:id" element={<ProjectDetail />} />
                <Route path="/project/:id/edit" element={<EditProject />} />
                <Route path="/my-projects" element={<MyProjects />} />
                <Route path="/explore" element={<Explore />} />
              </Routes>
            </main>
            <Footer />
            

            
            <Toaster 
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
              }}
            />
          </div>
        </Router>
      </Web3Provider>
    </QueryClientProvider>
  );
}

export default App; 