import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import TizenRemoteHandler from "@/components/TizenRemoteHandler";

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
                <div className="main-container">
                    <Sidebar />
                    <main className="content-area">
                        {children}
                    </main>
                </div>
            </body>
        </html>
    );
}
