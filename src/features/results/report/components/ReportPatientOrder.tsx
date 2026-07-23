import { PriorityBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import type { ReportOrderContext } from "../model/types.js";

const NOT_RECORDED = <span className="text-fg-subtle">Not recorded</span>;

function Field({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs uppercase tracking-wide text-fg-subtle">{term}</dt>
      <dd className="text-sm text-fg">{children}</dd>
    </div>
  );
}

/**
 * Patient + order context. Privacy-conscious: a fictional patient display name +
 * demo id only — never DOB, sex, MRN, address, phone/email, insurance, diagnosis,
 * history, or a clinical narrative. It carries a visible fictional-data statement.
 */
export function ReportPatientOrder({ order }: { order: ReportOrderContext }) {
  const time = (v: string | null) =>
    v ? <DateTimeText value={v} mode="datetime" size="sm" /> : NOT_RECORDED;

  return (
    <section aria-label="Patient and order" className="flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        <Field term="Patient">
          <span className="flex flex-col">
            <span>{order.patientDisplayName}</span>
            <EntityIdentifier value={order.demoPatientId} size="sm" />
          </span>
        </Field>
        <Field term="Order">{order.orderNumber}</Field>
        <Field term="Priority">
          <PriorityBadge priority={order.priority} />
        </Field>
        <Field term="Referring provider">
          {order.providerName
            ? `${order.providerName}${order.providerCredentials ? `, ${order.providerCredentials}` : ""}`
            : NOT_RECORDED}
        </Field>
        <Field term="Client">{order.clientName ?? NOT_RECORDED}</Field>
        <Field term="Collection site">
          {order.collectionSiteName ?? NOT_RECORDED}
        </Field>
        <Field term="Ordered">{time(order.orderedAt)}</Field>
        <Field term="Collected">{time(order.collectedAt)}</Field>
        <Field term="Received">{time(order.receivedAt)}</Field>
      </dl>
      <p className="text-xs text-fg-subtle">
        Patient and result information on this page is entirely fictional
        demonstration data.
      </p>
    </section>
  );
}
