'use client'
import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import {
  Card,
  CardContent,
  CardHeader,
} from "../components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from '../components/ui/dialog';
import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { Badge } from "./ui/badge";
import packageJson from '../../package.json';

interface Contributor {
  name: string;
  github: string;
  avatar: string;
  role?: string;
}

interface ContributorsProps {
  darkMode: boolean;
}

const contributors: Contributor[] = [
  {
    name: "Aman Maheshwari",
    github: "Amanmahe",
    avatar: "https://avatars.githubusercontent.com/Amanmahe",
  },
  {
    name: "Deepak Khatri",
    github: "lorforlinux",
    avatar: "https://avatars.githubusercontent.com/u/20015794?v=4",
  },
  {
    name: "Krishnanshu Mittal",
    github: "CIumsy",
    avatar: "https://avatars.githubusercontent.com/u/76506050?v=4",
  },
  {
    name: "Ritika Mishra",
    github: "Ritika8081",
    avatar: "https://avatars.githubusercontent.com/u/103934960?v=4",
  },
];

export default function Contributors({ darkMode }: ContributorsProps) {
  const iconBtnClasses = `p-1.5 rounded-full transition-all duration-300 text-slate-300 hover:text-cyan-400 hover:bg-cyan-500/10`;

  return (
    <Dialog>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <button
                type="button"
                className={iconBtnClasses}
                aria-label="View contributors"
              >
                <CircleAlert className="h-5 w-5 cursor-pointer" />
              </button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p className="bg-slate-800 text-slate-200">Contributors</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <DialogContent className="max-w-[90vw] sm:max-w-[650px] bg-[#0B0F19] border border-cyan-500/20" style={{ padding: "10px", boxShadow: '0 0 40px rgba(0,240,255,0.1)' }}>
        <DialogTitle className="text-2xl font-semibold">
          <div className="flex items-center space-x-4 gap-2">
            <h1 className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl font-light tracking-tight">
              <span className="font-bold text-slate-100">Cort</span>
              <span className="text-cyan-400 font-bold" style={{ textShadow: '0 0 10px rgba(0,240,255,0.5)' }}>EX</span>
            </h1>
            <Badge className="text-xs text-cyan-400 bg-cyan-500/10 border border-cyan-500/20" style={{ padding: "2px" }}>
              v{packageJson.version}
            </Badge>
          </div>
        </DialogTitle>

        <Card className="border-none shadow-none bg-transparent">
          <CardHeader className="p-0 mb-4">
            <div className="flex flex-col items-center w-full">
              <p className="text-2xl font-semibold neon-cyan">Contributors</p>
              <div className="flex items-center text-sm gap-2 mb-2 text-slate-400">
                Listed alphabetically
              </div>
              <div className="w-full h-px bg-cyan-500/15 my-2" style={{ margin: "10px" }} />
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {contributors.map((contributor) => (
                <ContributorCard
                  key={contributor.github}
                  contributor={contributor}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}

function ContributorCard({ contributor }: { contributor: Contributor }) {
  return (
    <Link
      href={`https://github.com/${contributor.github}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group"
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center space-y-3 p-3 rounded-xl transition-all duration-200 hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/20">
              <Avatar className="h-16 w-16 border-2 border-transparent group-hover:border-cyan-400/50 transition-all">
                <AvatarImage
                  src={`${contributor.avatar}?size=128`}
                  alt={contributor.name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-cyan-500/20 text-cyan-300">
                  {contributor.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>

              <div className="text-center">
                <p className="font-medium text-slate-200 group-hover:text-cyan-400 transition-colors">
                  {contributor.name}
                </p>
                <p className="text-xs mt-1 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                  @{contributor.github}
                </p>
              </div>
            </div>
          </TooltipTrigger>
        </Tooltip>
      </TooltipProvider>
    </Link>
  );
}
