import { formatVariantName } from "@/utils/formatting";

import React from "react";
import { BusinessInfo } from "@/config/BusinessInfo";
import { formatCurrency } from "@/utils/formatting";
import { formatSLDate } from "@/actions/utilAction";
import EBillDownloadButton from "./EBillDownloadButton";

interface EBillViewProps {
  order: any;
  daysRemaining?: number;
}

const EBillView: React.FC<EBillViewProps> = ({ order }) => {
  // Raw subtotal BEFORE any discounts
  const rawSubtotal = order.items?.reduce(
    (sum: number, item: any) => sum + item.price * item.quantity,
    0,
  ) || 0;

  const totalDiscount = order.discount || 0;

  return (
    <div className="min-h-screen font-sans bg-surface text-primary-dark">
      {/* HEADER CONTROLS SECTION */}
      <div className="w-full p-4 border-b border-default bg-surface">
        <div className="max-w-4xl mx-auto flex justify-end items-center">
          <EBillDownloadButton order={order} />
        </div>
      </div>

      {/* INVOICE PAPER AREA */}
      <div className="flex-1 w-full p-6 md:p-12 flex justify-center">
        <div className="w-full max-w-4xl p-8 md:p-12 shadow-2xl rounded-sm bg-surface">
          
          {/* Header Branding */}
          <div className="flex justify-between items-start border-b-2 pb-8 mb-8 border-default">
            <div className="flex flex-col gap-3">
              <img src="/logo.png" alt="neverbe." className="h-9 w-auto object-contain self-start" />
              <div>
                <h1 className="text-3xl font-black tracking-tight leading-none mb-1 font-mono">
                  INVOICE
                </h1>
                <span className="text-[11px] font-bold uppercase tracking-wider font-mono text-muted">
                  Official Receipt
                </span>
              </div>
            </div>

            <div className="text-right font-mono">
              <h2 className="text-lg font-bold mb-1">neverbe.</h2>
              <p className="text-xs leading-relaxed text-muted">
                {BusinessInfo.addressLine1}
                <br />
                {BusinessInfo.city}, Sri Lanka
              </p>
              <p className="text-xs mt-1 text-muted">{BusinessInfo.phone}</p>
            </div>
          </div>

          {/* Customer & Order Metadata Grid */}
          <div className="grid grid-cols-2 gap-8 mb-10 border-b pb-8 font-mono border-default">
            <div className="space-y-4">
              {order.customer && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-muted">
                    Invoice To
                  </span>
                  <p className="text-xs font-bold">{order.customer.name || "Walk-in Customer"}</p>
                  <p className="text-xs leading-relaxed font-sans text-muted">
                    {order.customer.address}
                    {order.customer.city && `, ${order.customer.city}`}
                    {order.customer.zip && ` ${order.customer.zip}`}
                  </p>
                  {order.customer.phone && <p className="text-[11px] font-mono mt-0.5 text-muted">Tel: {order.customer.phone}</p>}
                </div>
              )}

              {order.customer?.shippingAddress && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-muted">
                    Ship To
                  </span>
                  <p className="text-xs font-bold">{order.customer.shippingName || order.customer.name}</p>
                  <p className="text-xs leading-relaxed font-sans text-muted">
                    {order.customer.shippingAddress}
                    {order.customer.shippingCity && `, ${order.customer.shippingCity}`}
                    {order.customer.shippingZip && ` ${order.customer.shippingZip}`}
                  </p>
                </div>
              )}
            </div>

            <div className="text-right space-y-3 font-mono">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">Order No.</span>
                <p className="text-sm font-bold">#{order.orderId}</p>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">Date Issued</span>
                <p className="text-xs font-bold text-primary-dark">{formatSLDate(order.createdAt) || "N/A"}</p>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">Payment Status</span>
                <p className="text-xs font-bold uppercase text-success">{order.paymentStatus || "PENDING"}</p>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="mb-10 overflow-hidden rounded-xl border border-default">
            <table className="w-full text-xs font-mono">
              <thead className="border-b bg-surface border-default">
                <tr>
                  <th className="text-left font-bold uppercase py-3 px-4 text-muted">Item Description</th>
                  <th className="text-center font-bold uppercase py-3 px-3 text-muted">Size</th>
                  <th className="text-center font-bold uppercase py-3 px-3 text-muted">Qty</th>
                  <th className="text-right font-bold uppercase py-3 px-3 text-muted">Price</th>
                  <th className="text-right font-bold uppercase py-3 px-3 text-muted">Discount</th>
                  <th className="text-right font-bold uppercase py-3 px-4 text-muted">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-default">
                {order.items?.map((item: any, idx: number) => {
                  const originalTotal = (item.price || 0) * (item.quantity || 1);
                  const discountTotal = (item.discount || 0) * (item.quantity || 1);
                  const finalTotal = originalTotal - discountTotal;
                  return (
                  <tr key={idx} className="hover:bg-surface/50">
                    <td className="py-3 px-4 flex items-center gap-3">
                      {item.thumbnail && (
                        <img src={item.thumbnail} alt={item.name} className="w-10 h-10 object-cover rounded-md" />
                      )}
                      <div>
                        <p className="font-bold">{item.name}</p>
                        {item.variantName && <p className="text-[10px] text-muted">{formatVariantName(item.variantName)}</p>}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center text-primary-dark">{item.size || "—"}</td>
                    <td className="py-3 px-3 text-center text-primary-dark">{item.quantity || 1}</td>
                    <td className="py-3 px-3 text-right text-primary-dark">
                      {formatCurrency(originalTotal)}
                    </td>
                    <td className="py-3 px-3 text-right text-error">
                      {discountTotal > 0 ? `-${formatCurrency(discountTotal)}` : "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-bold">
                      {formatCurrency(finalTotal)}
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>

          {/* Financial Totals */}
          <div className="flex justify-end font-mono text-xs mb-8">
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="font-bold text-primary-dark">{formatCurrency(rawSubtotal)}</span>
              </div>

              {totalDiscount > 0 && (
                <div className="flex justify-between text-error">
                  <span>Total Discount</span>
                  <span className="font-bold">-{formatCurrency(totalDiscount)}</span>
                </div>
              )}

              {order.shippingFee !== undefined && order.shippingFee > 0 && (
                <div className="flex justify-between text-muted">
                  <span>Shipping Fee</span>
                  <span className="font-bold">{formatCurrency(order.shippingFee)}</span>
                </div>
              )}

              {order.fee !== undefined && order.fee > 0 && (
                <div className="flex justify-between text-muted">
                  <span>Processing Fee</span>
                  <span className="font-bold">{formatCurrency(order.fee)}</span>
                </div>
              )}

              <div className="pt-2 border-t-2 flex justify-between text-sm font-bold border-default text-primary-dark">
                <span className="uppercase">Grand Total</span>
                <span className="text-success">{formatCurrency(order.total || 0)}</span>
              </div>
            </div>
          </div>

          {/* Footer Notice */}
          <div className="pt-6 border-t text-center font-mono text-[10px] border-default text-muted">
            Thank you for choosing NeverBe! For support queries, contact info@neverbe.lk
          </div>
        </div>
      </div>
    </div>
  );
};

export default EBillView;
