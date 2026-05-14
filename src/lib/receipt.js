export function printReceipt(sale, storeInfo = {}) {
  const store = {
    name: storeInfo.name || 'SwiftPOS Store',
    address: storeInfo.address || '',
    phone: storeInfo.phone || '',
    taxNo: storeInfo.taxNo || '',
  };

  const fmt = (v) => `$${parseFloat(v || 0).toFixed(2)}`;

  const date = new Date(sale.createdAt || Date.now());

  const dateStr = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // =========================
  // ITEMS HTML
  // =========================

  const itemsHTML = (sale.items || [])
    .map((item) => {
      const discountPrice =
        item.discountType === 'percent'
          ? item.unitPrice * (1 - (item.discount || 0) / 100)
          : item.unitPrice - (item.discount || 0);

      return `
        <div class="item">
          
          <div class="item-name">
            ${item.productName}
          </div>

          <div class="item-row">
            <div class="item-left">
              ${item.quantity} x ${fmt(discountPrice)}
            </div>

            <div class="item-right">
              ${fmt(item.total)}
            </div>
          </div>

          ${
            item.discount > 0
              ? `
                <div class="discount">
                  Discount: ${
                    item.discountType === 'percent'
                      ? `${item.discount}%`
                      : fmt(item.discount)
                  }
                </div>
              `
              : ''
          }

        </div>
      `;
    })
    .join('');

  // =========================
  // PAYMENTS HTML
  // =========================

  const paymentsHTML = (sale.payments || [])
    .map(
      (payment) => `
        <div class="payment-row">
          <span style="text-transform: capitalize;">
            ${payment.method}
          </span>

          <span>
            ${fmt(payment.amount)}
          </span>
        </div>
      `
    )
    .join('');

  // =========================
  // FULL HTML
  // =========================

  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />

<title>Receipt - ${sale.invoiceNumber}</title>

<style>

  *{
    margin:0;
    padding:0;
    box-sizing:border-box;
  }

  html,
  body{
    width:80mm;
    max-width:80mm;
    overflow:hidden;
    background:#fff;
  }

  body{
    font-family:'Courier New', monospace;
    color:#000;
    padding:8px;
    font-size:11px;
    line-height:1.4;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .center{
    text-align:center;
  }

  .right{
    text-align:right;
  }

  .bold{
    font-weight:bold;
  }

  .store-name{
    font-size:20px;
    font-weight:bold;
    margin-bottom:2px;
  }

  .small{
    font-size:10px;
  }

  .divider{
    border-top:1px dashed #000;
    margin:8px 0;
  }

  .solid{
    border-top:1px solid #000;
    margin:8px 0;
  }

  .info-row{
    display:flex;
    justify-content:space-between;
    margin-bottom:2px;
  }

  .item{
    margin-bottom:8px;
  }

  .item-name{
    font-weight:bold;
    word-break:break-word;
  }

  .item-row{
    display:flex;
    justify-content:space-between;
    margin-top:2px;
    width:100%;
  }

  .item-left{
    width:70%;
  }

  .item-right{
    width:30%;
    text-align:right;
  }

  .discount{
    font-size:10px;
    padding-left:4px;
    color:#444;
    margin-top:2px;
  }

  .total-row{
    display:flex;
    justify-content:space-between;
    margin-bottom:4px;
  }

  .grand-total{
    display:flex;
    justify-content:space-between;
    font-size:18px;
    font-weight:bold;
    padding-top:4px;
    border-top:1px dashed #000;
    margin-top:4px;
  }

  .payment-row{
    display:flex;
    justify-content:space-between;
    margin-bottom:3px;
  }

  .footer{
    text-align:center;
    margin-top:10px;
    font-size:10px;
  }

  .cut-space{
    height:40px;
  }

  @media print{

    html,
    body{
      width:80mm;
    }

    @page{
      size:80mm auto;
      margin:0;
    }

  }

</style>
</head>

<body>

  <!-- STORE INFO -->

  <div class="center">

    <div class="store-name">
      ${store.name}
    </div>

    ${
      store.address
        ? `<div class="small">${store.address}</div>`
        : ''
    }

    ${
      store.phone
        ? `<div class="small">Tel: ${store.phone}</div>`
        : ''
    }

    ${
      store.taxNo
        ? `<div class="small">Tax No: ${store.taxNo}</div>`
        : ''
    }

  </div>

  <div class="solid"></div>

  <!-- ORDER INFO -->

  <div class="info-row">
    <span>Invoice</span>
    <span class="bold">${sale.invoiceNumber}</span>
  </div>

  <div class="info-row">
    <span>Date</span>
    <span>${dateStr}</span>
  </div>

  <div class="info-row">
    <span>Time</span>
    <span>${timeStr}</span>
  </div>

  ${
    sale.cashier?.name
      ? `
        <div class="info-row">
          <span>Cashier</span>
          <span>${sale.cashier.name}</span>
        </div>
      `
      : ''
  }

  ${
    sale.customer?.name
      ? `
        <div class="info-row">
          <span>Customer</span>
          <span>${sale.customer.name}</span>
        </div>
      `
      : ''
  }

  <div class="divider"></div>

  <!-- ITEMS -->

  ${itemsHTML}

  <div class="divider"></div>

  <!-- TOTALS -->

  <div class="total-row">
    <span>Subtotal</span>
    <span>${fmt(sale.subtotal)}</span>
  </div>

  ${
    (sale.discountAmount || 0) > 0
      ? `
        <div class="total-row">
          <span>Discount</span>
          <span>-${fmt(sale.discountAmount)}</span>
        </div>
      `
      : ''
  }

  ${
    (sale.taxAmount || 0) > 0
      ? `
        <div class="total-row">
          <span>Tax</span>
          <span>+${fmt(sale.taxAmount)}</span>
        </div>
      `
      : ''
  }

  <div class="grand-total">
    <span>TOTAL</span>
    <span>${fmt(sale.total)}</span>
  </div>

  <div class="divider"></div>

  <!-- PAYMENTS -->

  ${paymentsHTML}

  ${
    (sale.change || 0) > 0
      ? `
        <div class="total-row" style="margin-top:5px;">
          <span>Change</span>
          <span>${fmt(sale.change)}</span>
        </div>
      `
      : ''
  }

  ${
    (sale.loyaltyPointsEarned || 0) > 0
      ? `
        <div class="divider"></div>

        <div class="center small">
          Loyalty Points Earned:
          <b>${sale.loyaltyPointsEarned} pts</b>
        </div>
      `
      : ''
  }

  ${
    sale.notes
      ? `
        <div class="divider"></div>

        <div class="small">
          Note: ${sale.notes}
        </div>
      `
      : ''
  }

  <!-- FOOTER -->

  <div class="solid"></div>

  <div class="footer">
    <div>Thank you for your business!</div>

    <div style="margin-top:4px;">
      Powered by SwiftPOS
    </div>
  </div>

  <!-- SPACE FOR PAPER CUT -->

  <div class="cut-space"></div>

  <!-- PRINT -->

  <script>

    window.onload = () => {

      setTimeout(() => {

        window.print();

        window.onafterprint = () => {
          window.close();
        };

      }, 300);

    };

  </script>

</body>
</html>
`;

  const printWindow = window.open(
    '',
    '_blank',
    'width=450,height=700'
  );

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}