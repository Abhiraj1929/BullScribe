-- ============================================================================
-- AlphaPicks — optional seed data (run AFTER 0001_init.sql)
-- ============================================================================

insert into public.stock_recommendations
  (symbol, company_name, buy_range, target_price, stop_loss, rationale, is_published, created_at)
values
  ('RELIANCE', 'Reliance Industries Ltd', '₹2,880 - ₹2,940', 3250.00, 2760.00,
   'Consolidating above its 200-DMA with refining margins recovering and strong Jio/retail growth. Energy + digital mix keeps the multiple re-rating intact.',
   true, now() - interval '2 days'),
  ('HDFCBANK', 'HDFC Bank Ltd', '₹1,690 - ₹1,735', 1980.00, 1620.00,
   'Post-merger NIM pressure is normalising, deposit growth is re-accelerating and credit costs stay benign. Risk-reward is attractive at current valuations.',
   true, now() - interval '5 days'),
  ('TATAMOTORS', 'Tata Motors Ltd', '₹980 - ₹1,015', 1180.00, 930.00,
   'JLR volumes and free cash flow inflecting while the CV cycle turns up. Net debt free status by FY26 supports a re-rating.',
   true, now() - interval '9 days')
on conflict do nothing;
