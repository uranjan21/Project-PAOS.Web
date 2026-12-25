/**
 * PAOS's own icons, ported from the phone (`mobile/src/ui/icons`; `art.ts` is a verbatim copy, keep them
 * in step). Same names and props as Lucide's. Outline and soft fill take the icon's colour; the small detail
 * takes `--icon-accent` (the theme's detail colour; surfaces with their own ink set it to currentColor).
 * Plain controls (arrows, plus, close, tick) stay `lucide-react`.
 */
import { forwardRef } from 'react'
import type { LucideIcon, LucideProps } from 'lucide-react'

import { ART, type Art } from './art'

function icon(name: string, art: Art): LucideIcon {
  const Icon = forwardRef<SVGSVGElement, LucideProps>(function Icon({ size = 24, color = 'currentColor', fill, strokeWidth, absoluteStrokeWidth: _, children, ...rest }, ref) {
    // The accent only goes with inherited ink; an explicit colour keeps the icon one colour.
    const accent = color === 'currentColor' ? 'var(--icon-accent, currentColor)' : color
    const solid = fill !== undefined && fill !== 'none' // a filled star (a favourite)
    const width = Math.min(Number(strokeWidth ?? 1.6), 2)
    return (
      <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={width} aria-hidden="true" focusable="false" {...rest}>
        {art.s && <path d={art.s} fill={color} stroke="none" opacity={solid ? 1 : 0.16} />}
        {art.g && !solid && <path d={art.g} style={{ fill: accent }} stroke="none" />}
        {art.l && <path d={art.l} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />}
        {art.h && !solid && <path d={art.h} style={{ stroke: accent }} strokeWidth={width + 0.1} strokeLinecap="round" strokeLinejoin="round" />}
        {children}
      </svg>
    )
  })
  Icon.displayName = name
  return Icon as unknown as LucideIcon
}

export const Activity = icon('Activity', ART.activity);
export const Apple = icon('Apple', ART.apple);
export const Archive = icon('Archive', ART.archive);
export const ArchiveRestore = icon('ArchiveRestore', ART.archiveRestore);
export const ArrowLeftRight = icon('ArrowLeftRight', ART.arrowLeftRight);
export const Award = icon('Award', ART.award);
export const Baby = icon('Baby', ART.baby);
export const BadgeCheck = icon('BadgeCheck', ART.badgeCheck);
export const Banknote = icon('Banknote', ART.banknote);
export const BarChart3 = icon('BarChart3', ART.chartBars);
export const Bed = icon('Bed', ART.bed);
export const Bell = icon('Bell', ART.bell);
export const BellOff = icon('BellOff', ART.bellOff);
export const BellRing = icon('BellRing', ART.bellRing);
export const Bike = icon('Bike', ART.bike);
export const BookOpen = icon('BookOpen', ART.book);
export const Box = icon('Box', ART.box);
export const Brain = icon('Brain', ART.brain);
export const Briefcase = icon('Briefcase', ART.briefcase);
export const Bug = icon('Bug', ART.bug);
export const Building2 = icon('Building2', ART.building);
export const Bus = icon('Bus', ART.bus);
export const CalendarCheck = icon('CalendarCheck', ART.calendarCheck);
export const CalendarClock = icon('CalendarClock', ART.calendarClock);
export const CalendarDays = icon('CalendarDays', ART.calendar);
export const CalendarRange = icon('CalendarRange', ART.calendarRange);
export const Camera = icon('Camera', ART.camera);
export const Car = icon('Car', ART.car);
export const Carrot = icon('Carrot', ART.carrot);
export const ChartColumn = icon('ChartColumn', ART.chartBars);
export const ChartLine = icon('ChartLine', ART.chartLine);
export const ChartPie = icon('ChartPie', ART.chartPie);
export const CheckSquare = icon('CheckSquare', ART.squareCheck);
export const CircleUser = icon('CircleUser', ART.userCircle);
export const CircleUserRound = icon('CircleUserRound', ART.userCircle);
export const Clapperboard = icon('Clapperboard', ART.film);
export const Clock = icon('Clock', ART.clock);
export const Cloud = icon('Cloud', ART.cloud);
export const CloudOff = icon('CloudOff', ART.cloudOff);
export const CloudUpload = icon('CloudUpload', ART.cloudUpload);
export const CodeXml = icon('CodeXml', ART.code);
export const Coffee = icon('Coffee', ART.coffee);
export const Coins = icon('Coins', ART.coins);
export const Compass = icon('Compass', ART.compass);
export const Cookie = icon('Cookie', ART.cookie);
export const CreditCard = icon('CreditCard', ART.creditCard);
export const DatabaseBackup = icon('DatabaseBackup', ART.database);
export const Droplets = icon('Droplets', ART.droplets);
export const Dumbbell = icon('Dumbbell', ART.dumbbell);
export const FileDown = icon('FileDown', ART.fileDown);
export const FileLock = icon('FileLock', ART.fileLock);
export const FileSpreadsheet = icon('FileSpreadsheet', ART.fileSheet);
export const FileText = icon('FileText', ART.fileText);
export const FileUp = icon('FileUp', ART.fileUp);
export const Film = icon('Film', ART.film);
export const Fingerprint = icon('Fingerprint', ART.fingerprint);
export const FingerprintPattern = icon('FingerprintPattern', ART.fingerprint);
export const Flag = icon('Flag', ART.flag);
export const Flame = icon('Flame', ART.flame);
export const FlaskConical = icon('FlaskConical', ART.flask);
export const FolderGit2 = icon('FolderGit2', ART.folderCode);
export const FolderInput = icon('FolderInput', ART.folderInput);
export const FolderKanban = icon('FolderKanban', ART.folderCheck);
export const FolderOpen = icon('FolderOpen', ART.folderOpen);
export const Footprints = icon('Footprints', ART.footprints);
export const Fuel = icon('Fuel', ART.fuel);
export const Gamepad2 = icon('Gamepad2', ART.gamepad);
export const Gauge = icon('Gauge', ART.gauge);
export const Gift = icon('Gift', ART.gift);
export const GlassWater = icon('GlassWater', ART.glass);
export const GraduationCap = icon('GraduationCap', ART.graduationCap);
export const HandCoins = icon('HandCoins', ART.handCoins);
export const Heart = icon('Heart', ART.heart);
export const HeartPulse = icon('HeartPulse', ART.heartPulse);
export const History = icon('History', ART.history);
export const House = icon('House', ART.house);
export const IdCard = icon('IdCard', ART.idCard);
export const Inbox = icon('Inbox', ART.inbox);
export const IndianRupee = icon('IndianRupee', ART.rupee);
export const KeyRound = icon('KeyRound', ART.key);
export const Landmark = icon('Landmark', ART.landmark);
export const Laptop = icon('Laptop', ART.laptop);
export const Layers = icon('Layers', ART.layers);
export const LayoutGrid = icon('LayoutGrid', ART.layoutGrid);
export const Leaf = icon('Leaf', ART.leaf);
export const LifeBuoy = icon('LifeBuoy', ART.lifeBuoy);
export const Lightbulb = icon('Lightbulb', ART.lightbulb);
export const ListChecks = icon('ListChecks', ART.listChecks);
export const ListPlus = icon('ListPlus', ART.listPlus);
export const ListTodo = icon('ListTodo', ART.listChecks);
export const Lock = icon('Lock', ART.lock);
export const Mail = icon('Mail', ART.mail);
export const Moon = icon('Moon', ART.moon);
export const Music = icon('Music', ART.music);
export const NotebookPen = icon('NotebookPen', ART.notebookPen);
export const NotebookText = icon('NotebookText', ART.notebook);
export const Palette = icon('Palette', ART.palette);
export const PartyPopper = icon('PartyPopper', ART.party);
export const PawPrint = icon('PawPrint', ART.paw);
export const PersonStanding = icon('PersonStanding', ART.yoga);
export const PieChart = icon('PieChart', ART.chartPie);
export const PiggyBank = icon('PiggyBank', ART.piggyBank);
export const Pill = icon('Pill', ART.pill);
export const Pizza = icon('Pizza', ART.pizza);
export const Plane = icon('Plane', ART.plane);
export const Receipt = icon('Receipt', ART.receipt);
export const ReceiptText = icon('ReceiptText', ART.receipt);
export const Repeat = icon('Repeat', ART.repeat);
export const Ruler = icon('Ruler', ART.ruler);
export const Salad = icon('Salad', ART.salad);
export const Scale = icon('Scale', ART.scale);
export const Scissors = icon('Scissors', ART.scissors);
export const ScrollText = icon('ScrollText', ART.receipt);
export const Settings = icon('Settings', ART.settings);
export const Shapes = icon('Shapes', ART.shapes);
export const Shield = icon('Shield', ART.shield);
export const ShieldAlert = icon('ShieldAlert', ART.shieldAlert);
export const ShieldCheck = icon('ShieldCheck', ART.shieldCheck);
export const Shirt = icon('Shirt', ART.shirt);
export const ShoppingBag = icon('ShoppingBag', ART.bag);
export const ShoppingCart = icon('ShoppingCart', ART.cart);
export const ShowerHead = icon('ShowerHead', ART.shower);
export const Smartphone = icon('Smartphone', ART.smartphone);
export const Smile = icon('Smile', ART.smile);
export const Soup = icon('Soup', ART.soup);
export const Sparkles = icon('Sparkles', ART.sparkles);
export const SquareCheck = icon('SquareCheck', ART.squareCheck);
export const Star = icon('Star', ART.star);
export const Stethoscope = icon('Stethoscope', ART.stethoscope);
export const StickyNote = icon('StickyNote', ART.note);
export const Sun = icon('Sun', ART.sun);
export const Sunrise = icon('Sunrise', ART.sunrise);
export const Tag = icon('Tag', ART.tag);
export const Tags = icon('Tags', ART.tags);
export const Target = icon('Target', ART.target);
export const Ticket = icon('Ticket', ART.ticket);
export const Timer = icon('Timer', ART.timer);
export const TrainFront = icon('TrainFront', ART.train);
export const TrendingDown = icon('TrendingDown', ART.trendingDown);
export const TrendingUp = icon('TrendingUp', ART.trendingUp);
export const Trophy = icon('Trophy', ART.trophy);
export const UserPlus = icon('UserPlus', ART.userPlus);
export const UserRound = icon('UserRound', ART.user);
export const UserRoundX = icon('UserRoundX', ART.userX);
export const Users = icon('Users', ART.users);
export const UsersRound = icon('UsersRound', ART.users);
export const Utensils = icon('Utensils', ART.utensils);
export const Wallet = icon('Wallet', ART.wallet);
export const Wifi = icon('Wifi', ART.wifi);
export const Wind = icon('Wind', ART.wind);
export const Wrench = icon('Wrench', ART.wrench);
export const Zap = icon('Zap', ART.zap);
