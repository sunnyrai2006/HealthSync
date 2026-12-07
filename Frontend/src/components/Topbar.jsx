
import React from "react";
import { Search, Bell, ChevronDown } from "lucide-react";

export default function Topbar({ user }) {
    const displayName =
        user?.displayName ||
        user?.email?.split("@")[0] ||
        "User";

    const initial = displayName.charAt(0).toUpperCase();

    return (
        <header className="topbar">
            <div className="crumb">
                Workspace <span>/</span> <b>Health dashboard</b>
            </div>

            <div className="top-actions">

                <div className="user-mini">
                    <div className="avatar">{initial}</div>

                    <span>
                        <b>{displayName}</b>
                        <small>Member</small>
                    </span>
                </div>
            </div>
        </header>
    );
}
