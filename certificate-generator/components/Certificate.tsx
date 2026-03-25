import React from 'react';
import QRCode from 'react-qr-code';
import { Watermark } from './Watermark';
import { CertificateData } from '../types';
import { OwlIcon } from './OwlIcon';

interface CertificateProps {
  data: CertificateData;
}

// Placeholder Logo Component
const LogoPlaceholder = () => (
  <div className="w-32 h-10 bg-gray-400" />
);

export const Certificate: React.FC<CertificateProps> = ({ data }) => {
  return (
    <div
      id="certificate-visual"
      className="relative w-[1100px] h-[780px] bg-cert-cream shadow-2xl flex overflow-hidden"
    >
      
      {/* Left Sidebar (Dark Area) */}
      <div className="w-[30%] bg-cert-dark flex flex-col items-center justify-center relative z-20">
        <div className="w-56 h-56 transform -translate-x-2"> {/* Slight offset to center visually */}
           <OwlIcon className="w-full h-full shadow-lg" />
        </div>
      </div>

      {/* Right Content Area */}
      <div className="w-[70%] relative flex flex-col p-16 pl-20 bg-cert-cream">
        
        {/* Animated Background - Positioned absolutely to cover right side */}
        <Watermark />

        {/* Content Layer */}
        <div className="relative z-10 flex flex-col h-full justify-between">
          
          {/* Header Section */}
          <div className="flex flex-col">
            <div className="mb-16">
              <h1 className="font-display font-bold text-black leading-[0.9] text-[4rem] tracking-tight">
                CERTIFICATE
                <br />
                OF ACCOMPLISHMENT
              </h1>
            </div>

            {/* Content Group */}
            <div className="flex flex-col gap-12">
              
              {/* Recipient Section */}
              <div>
                <p className="text-cert-gold font-bold tracking-[0.15em] text-sm mb-2 uppercase">
                  Has been awarded to
                </p>
                <h2 className="text-5xl font-display font-bold text-black uppercase tracking-wide">
                  {data.recipientName}
                </h2>
              </div>

              {/* Course Section */}
              <div>
                <p className="text-cert-gold font-bold tracking-[0.15em] text-sm mb-2 uppercase">
                  For successfully completing
                </p>
                <h3 className="text-4xl font-display font-bold text-black uppercase leading-tight max-w-2xl">
                  {data.courseName}
                </h3>
              </div>

              {/* Date Section */}
              <div>
                <p className="text-cert-gold font-bold tracking-[0.15em] text-sm mb-1 uppercase">
                  Completed on
                </p>
                <p className="text-3xl font-display font-bold text-black uppercase">
                  {data.completionDate}
                </p>
              </div>
            </div>
          </div>

          {/* Footer Section */}
          <div className="flex justify-between items-end mt-auto pt-8 gap-8">
            {/* Host Logo */}
            <div className="min-w-0 flex-shrink">
              <p className="text-cert-gold font-bold tracking-[0.2em] text-[10px] mb-2 uppercase">
                Hosted by:
              </p>
              <p className="font-display font-bold text-black text-sm uppercase tracking-wide mb-2 max-w-[200px] leading-tight">
                {data.hostName}
              </p>
              <LogoPlaceholder />
            </div>

            {data.verifyUrl ? (
              <div className="flex flex-col items-center justify-end flex-shrink-0">
                <div className="p-2 bg-white rounded-sm shadow-sm border border-gray-200/80">
                  <QRCode
                    value={data.verifyUrl}
                    size={112}
                    level="M"
                    title="Verify this certificate on TradeTrust"
                  />
                </div>
                <p className="text-cert-gold font-bold tracking-[0.15em] text-[9px] mt-2 uppercase text-center max-w-[140px] leading-tight">
                  Scan to verify
                </p>
              </div>
            ) : null}

            {/* Signature */}
            <div className="text-right min-w-[200px] flex-shrink-0">
               {/* Signature Line */}
              <div className="w-full h-px bg-gray-300 mb-4"></div>
              <p className="text-black font-bold font-display uppercase text-sm tracking-widest">
                {data.signerName}
              </p>
              <p className="text-gray-500 font-medium text-xs mt-1">
                {data.signerTitle}
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};