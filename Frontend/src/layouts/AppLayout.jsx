
import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { auth } from "../firebase";
import { Menu, X } from "lucide-react";

export default function AppLayout({ children }) {
    const user = auth.currentUser;
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const closeMobileMenu = () => setMobileMenuOpen(false);

    return (
        <div className="app-shell">
            <Sidebar
                user={user}
                isOpen={mobileMenuOpen}
                onClose={closeMobileMenu}
            />

            {mobileMenuOpen && (
                <button
                    className="mobile-sidebar-overlay"
                    onClick={closeMobileMenu}
                    aria-label="Close navigation menu"
                />
            )}

            <main className="main-area">
                <div className="mobile-topbar-wrap">
                    <button
                        className="mobile-menu-button"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        aria-label={
                            mobileMenuOpen
                                ? "Close navigation menu"
                                : "Open navigation menu"
                        }
                        aria-expanded={mobileMenuOpen}
                    >
                        {mobileMenuOpen
                            ? <X size={22} />
                            : <Menu size={22} />
                        }
                    </button>

                    <Topbar user={user} />
                </div>

                <div className="page">{children}</div>
            </main>
        </div>
    );
}
