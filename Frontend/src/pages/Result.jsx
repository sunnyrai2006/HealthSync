import React from "react";
import { AlertTriangle, CheckCircle2, Download } from "lucide-react";
import AppLayout from "../layouts/AppLayout";
import PageHeading from "../components/PageHeading";

export default function Result() {
  return (
    <AppLayout>
      <PageHeading eyebrow="SCREENING REPORT" title="Eye Screening Result" subtitle="A sample result layout based on your design reference." />
      <div className="result-banner"><div><span className="eyebrow">SCREENING SUMMARY</span><h2>Cataract</h2><p>Illustrative demo result · Not a medical diagnosis</p><div className="progress"><i /></div><small>Model confidence display placeholder</small></div><div className="eye-art">👁️</div></div>
      <div className="panel">
        <h3>What this may mean</h3>
        <p className="muted">A cataract involves clouding of the eye's natural lens. Only an eye-care professional can confirm a diagnosis through an examination.</p>
        <div className="notice warning"><AlertTriangle size={17} /> This sample screen is not connected to an AI model. Do not use it for medical decisions.</div>
        <h3 className="mt">Recommended next steps</h3>
        <div className="next-step"><CheckCircle2 /> Discuss the result with an ophthalmologist.</div>
        <div className="next-step"><CheckCircle2 /> Seek urgent care for sudden vision loss or severe eye pain.</div>
        <button className="btn btn-primary mt"><Download size={15} /> Download report</button>
      </div>
    </AppLayout>
  );
}