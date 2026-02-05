import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

const Layout = ({ children, showSidebar = false }) => {
  return (
    <div className="h-screen bg-base-100 overflow-hidden">
      <div className="flex h-full">
        {showSidebar && <Sidebar />}

        <div className={`flex-1 flex flex-col h-full overflow-hidden ${showSidebar ? 'lg:ml-64' : ''}`}>
          <Navbar />

          <main className="flex-1 overflow-y-auto bg-base-100" style={{ overflowX: 'visible' }}>{children}</main>
        </div>
      </div>
    </div>
  );
};
export default Layout;
