import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import TizenRemoteHandler from "@/components/TizenRemoteHandler";
import DeviceGuard from "@/components/DeviceGuard";

export const metadata: Metadata = {
    title: "IBO Smarters - Premium IPTV Player",
    description: "Experience high-quality IPTV streaming on any device.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body>
                <TizenRemoteHandler />
                <DeviceGuard>
                    <div className="main-container">
                        <Sidebar />
                        <main className="content-area">
                            {children}
                        </main>
                    </div>
                </DeviceGuard>
            </body>
        </html>
    );
}
