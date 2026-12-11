-- METRO All In Services: run this whole file once in Supabase -> SQL Editor -> New query -> Run

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role text not null default 'user' check (role in ('user','worker','admin')),
  created_at timestamptz default now()
);

create table if not exists public.services (
  id text primary key,
  name text not null,
  category text not null check (category in ('SOCIAL','EVENT','HOME')),
  description text not null default '',
  icon text not null default '🛠️',
  priority text check (priority in ('HIGH','MEDIUM','LOW')),
  is_trending boolean not null default false,
  trending_rank int not null default 0,
  is_active boolean not null default true,
  sort_order bigint generated always as identity,
  created_at timestamptz default now()
);

create sequence if not exists public.worker_seq start 1;
create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  worker_code text unique not null default ('MTR-W-' || lpad(nextval('public.worker_seq')::text, 4, '0')),
  full_name text not null,
  phone text not null,
  email text,
  skill text,
  area text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE')),
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text,
  customer_phone text,
  service_id text,
  service_name text not null,
  status text not null default 'INQUIRY' check (status in ('INQUIRY','CONTACTED','ASSIGNED','COMPLETED','CANCELLED')),
  worker_id uuid references public.workers(id) on delete set null,
  notes text,
  created_at timestamptz default now()
);

-- helper: is the current user an admin?
create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- auto-create a profile when someone signs up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email, new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- stop normal users from promoting themselves
create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;
drop trigger if exists protect_role_trg on public.profiles;
create trigger protect_role_trg before update on public.profiles
  for each row execute function public.protect_role();

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.workers  enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles update" on public.profiles;
create policy "profiles read"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles update" on public.profiles for update using (id = auth.uid() or public.is_admin());

drop policy if exists "services read"  on public.services;
drop policy if exists "services admin" on public.services;
create policy "services read"  on public.services for select using (is_active or public.is_admin());
create policy "services admin" on public.services for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "workers admin" on public.workers;
create policy "workers admin" on public.workers for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "bookings read"   on public.bookings;
drop policy if exists "bookings insert" on public.bookings;
drop policy if exists "bookings admin"  on public.bookings;
create policy "bookings read"   on public.bookings for select using (user_id = auth.uid() or public.is_admin());
create policy "bookings insert" on public.bookings for insert with check (user_id = auth.uid());
create policy "bookings admin"  on public.bookings for all using (public.is_admin()) with check (public.is_admin());

-- seed: your 131 services (first 19 flagged trending in your old order)
insert into public.services (id,name,category,description,icon,priority,is_trending,trending_rank) values
('s1','Passport (Fresh/Reissue)','SOCIAL','Complete assistance for Indian Passport applications and PCC.','🛂','HIGH',true,19),
('s2','Income Certificate','SOCIAL','Official proof of income for subsidies and legal use.','💰','HIGH',true,17),
('s3','Caste Certificate','SOCIAL','Verified caste identification documents (SC/ST/OBC).','📜','HIGH',true,18),
('s4','Ration Card Services','SOCIAL','New card application, member addition, and updates.','🌾','HIGH',true,16),
('s42','Car Rental Services','SOCIAL','Sedans, SUVs, and luxury cars for rent.','🚗','HIGH',true,10),
('s43','Govt. Documentation','SOCIAL','Consultancy for all types of government documents.','🗂️','HIGH',true,15),
('s5','Aadhar Card Update','SOCIAL','Biometric and demographic updates for Aadhar.','🆔',null,false,0),
('s6','PAN Card Registration','SOCIAL','Instant e-PAN and physical card processing.','💳',null,false,0),
('s7','Driving License (LL/DL)','SOCIAL','Learner and Permanent license slot booking assistance.','🚗',null,false,0),
('s8','Marriage Registration','SOCIAL','Legal marriage certificate issuance and notarization.','💍',null,false,0),
('s9','Voter ID Card','SOCIAL','New Voter ID application and corrections.','🗳️',null,false,0),
('s10','Birth Certificate','SOCIAL','Official birth record issuance and corrections.','👶',null,false,0),
('s11','Death Certificate','SOCIAL','Assistance in obtaining legal death records.','⚰️',null,false,0),
('s12','Domicile Certificate','SOCIAL','Proof of residence for educational and job purposes.','🏠',null,false,0),
('s13','Senior Citizen Card','SOCIAL','Government identity card for senior citizen benefits.','👴',null,false,0),
('s14','Disability Certificate','SOCIAL','UDID card registration and processing.','♿',null,false,0),
('s15','Employment Exchange','SOCIAL','Registration for state employment exchange programs.','💼',null,false,0),
('s16','GST Registration','SOCIAL','New GSTIN registration for businesses.','📊',null,false,0),
('s17','Udyam Registration','SOCIAL','MSME registration for small businesses.','🏭',null,false,0),
('s18','FSSAI Food License','SOCIAL','Food safety registration and licensing.','🥗',null,false,0),
('s19','Shop & Establishment','SOCIAL','Labor department registration for shops.','🏪',null,false,0),
('s20','Trade License','SOCIAL','Municipal trade license application.','⚖️',null,false,0),
('s21','Property Tax Payment','SOCIAL','Assistance with online property tax payments.','🏘️',null,false,0),
('s22','Electricity Name Change','SOCIAL','Transfer of electricity meter ownership.','⚡',null,false,0),
('s23','Water Connection','SOCIAL','New water connection application forms.','🚰',null,false,0),
('s24','PF Withdrawal','SOCIAL','EPF claim settlement and KYC assistance.','🏦',null,false,0),
('s25','Pension Scheme','SOCIAL','Application for government pension schemes.','👵',null,false,0),
('s26','Ayushman Bharat Card','SOCIAL','Health ID card generation.','🏥',null,false,0),
('s27','E-Shram Card','SOCIAL','Registration for unorganized sector workers.','👷',null,false,0),
('s28','Kisan Credit Card','SOCIAL','KCC application for farmers.','🚜',null,false,0),
('s29','Land Mutation','SOCIAL','Assistance with property mutation records.','🗺️',null,false,0),
('s30','Encumbrance Cert (EC)','SOCIAL','Property EC retrieval and verification.','📄',null,false,0),
('s31','Legal Heir Certificate','SOCIAL','Succession certificate documentation.','👨‍👩‍👧‍👦',null,false,0),
('s32','Affidavit Services','SOCIAL','Name change, gap year, and general affidavits.','✍️',null,false,0),
('s33','Rental Agreement','SOCIAL','Drafting and registering rent agreements.','📝',null,false,0),
('s34','Notary Services','SOCIAL','Document notarization and attestation.','🖋️',null,false,0),
('s35','Visa Assistance','SOCIAL','Tourist and student visa filling assistance.','✈️',null,false,0),
('s36','Travel Insurance','SOCIAL','Domestic and international travel insurance.','🛡️',null,false,0),
('s37','Vehicle RC Transfer','SOCIAL','Ownership transfer of vehicle registration.','🚙',null,false,0),
('s38','Fastag Services','SOCIAL','New Fastag and KYC updates.','🛣️',null,false,0),
('s39','Digital Signature (DSC)','SOCIAL','Class 3 DSC for tenders and filing.','🔑',null,false,0),
('s40','ITR Filing','SOCIAL','Income Tax Return filing assistance.','📑',null,false,0),
('s41','Character Certificate','SOCIAL','Police Clearance Certificate (PCC).','👮',null,false,0),
('e1','Event Management','EVENT','End-to-end premium coordination for all events.','🎉','HIGH',true,11),
('e4','Premium Catering','EVENT','Luxury buffet and fine dining solutions.','🍱','HIGH',true,12),
('e41','Waiters & Servers','EVENT','Professional serving staff for parties and events.','🤵','MEDIUM',true,14),
('e100','Pan Stall (Speciality)','EVENT','Traditional and flavored pan stalls for guests.','🍃','MEDIUM',false,0),
('e101','Tea & Coffee Stall','EVENT','Professional hot beverage stations for events.','☕','MEDIUM',false,0),
('e2','Professional Bodyguards','EVENT','Elite VIP security and bouncers.','💂',null,true,13),
('e5','Photography & Film','EVENT','Candid event coverage and cinematography.','📸',null,false,0),
('e6','Wedding Planning','EVENT','Complete wedding choreography and logistics.','💒',null,false,0),
('e7','Birthday Parties','EVENT','Themed birthday planning for kids and adults.','🎂',null,false,0),
('e8','Anniversary Setup','EVENT','Romantic decor and dining arrangements.','💑',null,false,0),
('e9','Baby Shower (Godh Bharai)','EVENT','Traditional rituals and function management.','🤰',null,false,0),
('e10','Naming Ceremony','EVENT','Cradle ceremony planning and decor.','👶',null,false,0),
('e11','House Warming','EVENT','Griha Pravesh puja and catering.','🏠',null,false,0),
('e12','Mocktail Bar','EVENT','Professional bartenders and exotic drinks.','🍸',null,false,0),
('e13','Fresh Juice Counter','EVENT','Live fruit juice stations.','🥤',null,false,0),
('e14','Chaat Counter','EVENT','Dilli style street food stalls.','🍲',null,false,0),
('e15','Popcorn & Candy Floss','EVENT','Fun snack stations for kids.','🍿',null,false,0),
('e16','Ice Cream Parlour','EVENT','Live stone ice cream and scoops.','🍦',null,false,0),
('e17','Chocolate Fountain','EVENT','Premium fondue with exotic dips.','🍫',null,false,0),
('e18','Fruit Display','EVENT','Artistic fruit carving and salad bars.','🍉',null,false,0),
('e19','Floral Decoration','EVENT','Exotic flower arrangements and stages.','🌺',null,false,0),
('e20','Balloon Decoration','EVENT','Arches and themed balloon art.','🎈',null,false,0),
('e21','Mandap Decoration','EVENT','Traditional vedic wedding altars.','🕉️',null,false,0),
('e22','DJ & Sound System','EVENT','High-wattage sound and professional DJs.','🎧',null,false,0),
('e23','Live Band','EVENT','Orchestra and live singers.','🎤',null,false,0),
('e24','Drone Shoot','EVENT','4K aerial cinematography.','🚁',null,false,0),
('e25','Pre-wedding Shoot','EVENT','Cinematic locations and photography.','💏',null,false,0),
('e26','Anchor / Emcee','EVENT','Professional hosts for engagement/events.','🎙️',null,false,0),
('e27','Magician Show','EVENT','Entertainment for kids parties.','🎩',null,false,0),
('e28','Mehendi Artist','EVENT','Intricate bridal and guest henna.','💅',null,false,0),
('e29','Bridal Makeup','EVENT','HD and Airbrush makeup artists.','💄',null,false,0),
('e30','Valet Parking','EVENT','Professional drivers for guest cars.','🚗',null,false,0),
('e31','Generator Rental','EVENT','Silent DG sets for power backup.','🔋',null,false,0),
('e32','Tent & Furniture','EVENT','Premium chairs, tables and shamianas.','⛺',null,false,0),
('e33','Cooler/AC Rental','EVENT','Climate control for outdoor events.','❄️',null,false,0),
('e34','Welcome Hostesses','EVENT','Professional staff for guest welcoming.','👩‍💼',null,false,0),
('e35','Return Gifts','EVENT','Customized packaging and hampers.','🎁',null,false,0),
('e36','Tattoo Artist','EVENT','Temporary tattoos for parties.','🎨',null,false,0),
('e37','Live Dhol','EVENT','Punjabi dhol players for baarat.','🥁',null,false,0),
('e38','Fireworks','EVENT','Cold pyro and sky shots.','🎆',null,false,0),
('e39','Vintage Car Rental','EVENT','Luxury cars for groom entry.','🚙',null,false,0),
('e40','Corporate Conference','EVENT','Projectors, mic, and podium setup.','📽️',null,false,0),
('h42','Property Dealing','HOME','Real estate buying, selling, and rental services.','🏢','HIGH',true,1),
('h41','Construction Services','HOME','Full-scale building and civil construction.','🏗️','HIGH',true,2),
('h100','Red Bricks (Lal Patthar)','HOME','High-quality construction bricks.','🧱','HIGH',true,3),
('h101','Cement (Premium Grade)','HOME','Ultratech/ACC brands for strength.','🏗️','HIGH',true,4),
('h102','Concrete Solutions','HOME','Ready-mix and site concrete services.','🚐','MEDIUM',true,5),
('h11','Professional Painter','HOME','Interior and exterior premium painting.','🎨','MEDIUM',true,6),
('h33','Interior Design','HOME','3D consultation and planning.','📐','MEDIUM',true,8),
('h43','Architecture','HOME','Blueprints, 3D modeling, and structural design.','📐','HIGH',true,9),
('h1','Plumbing Repair','HOME','Expert plumbing and leakage solutions.','🚰',null,false,0),
('h2','Electrical Systems','HOME','Wiring, MCB, and switch repairs.','⚡',null,false,0),
('h3','Sand Supply','HOME','River sand and M-Sand delivery.','🚛',null,false,0),
('h4','Aggregate (Gitti)','HOME','Construction stone chips (20mm/40mm).','🪨',null,false,0),
('h5','TMT Steel Bars','HOME','Original TMT bars for columns/beams.','⛓️',null,false,0),
('h6','Water Tank Cleaning','HOME','Mechanized underground/overhead cleaning.','🧹',null,false,0),
('h7','Inverter Installation','HOME','Home UPS and battery setup.','🔋',null,false,0),
('h8','Waterproofing','HOME','Roof and terrace leakage treatment.','☔',null,false,0),
('h9','Tile Laying','HOME','Vitrified, ceramic, and marble flooring.','💠',null,false,0),
('h10','Marble Polishing','HOME','Diamond polishing for old floors.','✨',null,false,0),
('h12','Carpentry Services','HOME','Furniture repair and new woodwork.','🪚',null,false,0),
('h13','Modular Kitchen','HOME','Custom kitchen design and installation.','🍳',null,false,0),
('h14','Wardrobe Making','HOME','Sliding and hinged cupboard work.','🚪',null,false,0),
('h15','Window Installation','HOME','UPVC and Aluminium windows.','🪟',null,false,0),
('h16','False Ceiling','HOME','POP and Gypsum ceiling designs.','☁️',null,false,0),
('h17','Grill Fabrication','HOME','Safety grills and main gates.','🪜',null,false,0),
('h18','Pest Control','HOME','Cockroach and termite treatment.','🦗',null,false,0),
('h19','Deep Cleaning','HOME','Full home sanitization and cleaning.','🧼',null,false,0),
('h20','Bathroom Cleaning','HOME','Acid wash and stain removal.','🚽',null,false,0),
('h21','Sofa Cleaning','HOME','Fabric shampooing and vacuuming.','🛋️',null,false,0),
('h22','AC Service','HOME','Split/Window AC jet service.','❄️',null,false,0),
('h23','RO Purifier Service','HOME','Filter change and membrane repair.','💧',null,false,0),
('h24','Geyser Repair','HOME','Heating element change and service.','🔥',null,false,0),
('h25','Washing Machine','HOME','Drum cleaning and motor repair.','🧺',null,false,0),
('h26','Refrigerator Repair','HOME','Gas refilling and compressor check.','🧊',null,false,0),
('h27','Microwave Repair','HOME','Magnetron and panel repair.','📡',null,false,0),
('h28','Chimney Cleaning','HOME','Oil and grease removal.','♨️',null,false,0),
('h29','CCTV Installation','HOME','Security camera setup and DVR.','📹',null,true,7),
('h30','Smart Automation','HOME','Alexa/Google Home smart switching.','🤖',null,false,0),
('h31','Solar Panels','HOME','Rooftop solar power installation.','☀️',null,false,0),
('h32','Gardening','HOME','Vertical gardens and landscaping.','🌱',null,false,0),
('h34','Civil Contractor','HOME','Labor supply for construction.','👷‍♂️',null,false,0),
('h35','Borewell Drilling','HOME','New borewell and pump installation.','🕳️',null,false,0),
('h36','Sump Tank Const.','HOME','Underground water storage construction.','📦',null,false,0),
('h37','Roof Shed Work','HOME','Tin and Polycarbonate sheds.','🏠',null,false,0),
('h38','Glass Work','HOME','Mirrors and toughened glass fitting.','🔍',null,false,0),
('h39','Curtain Installation','HOME','Rod fixing and blinds installation.','🪟',null,false,0),
('h40','Mosquito Net','HOME','Velcro and sliding nets for windows.','🦟',null,false,0)
on conflict (id) do nothing;
