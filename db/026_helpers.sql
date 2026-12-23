-- Members who help admin with some of the questions. What each may do is in domain/rights.ts.
alter table people add column helps text check (helps in ('helper', 'dna'));
