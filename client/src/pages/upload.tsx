import { useState, useRef } from "react";
import { useUploadFile, useFiles } from "@/hooks/use-ach";
import { UploadCloud, FileText, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function UploadPage() {
  const { data: files, isLoading: isLoadingFiles } = useFiles();
  const uploadMutation = useUploadFile();
  const { toast } = useToast();
  
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const validExtensions = ['.txt', '.csv', '.ach', '.nacha'];
    if (!validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))) {
      toast({
        variant: "destructive",
        title: "Invalid File",
        description: "Please upload a NACHA format file (.txt, .ach, .nacha, .csv)",
      });
      return;
    }
    
    uploadMutation.mutate(file, {
      onSuccess: () => {
        toast({
          title: "File Uploaded",
          description: "File is now being processed by the AI engine.",
        });
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Upload Failed",
          description: err.message,
        });
      }
    });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Upload ACH Return File</h1>
        <p className="text-muted-foreground mt-1">Upload daily return files to automatically extract and analyze errors.</p>
      </div>

      {/* Dropzone */}
      <div 
        className={`
          border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200
          ${isDragging ? 'border-primary bg-primary/5 scale-[1.02]' : 'border-border bg-card hover:border-primary/50 hover:bg-accent/50'}
          ${uploadMutation.isPending ? 'opacity-50 pointer-events-none' : ''}
        `}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept=".txt,.csv,.ach,.nacha"
          onChange={(e) => e.target.files && handleFile(e.target.files[0])}
        />
        
        {uploadMutation.isPending ? (
          <div className="flex flex-col items-center justify-center space-y-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
            <div className="text-lg font-semibold">Processing File with AI...</div>
            <p className="text-muted-foreground text-sm">Extracting transactions and generating recommendations.</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-4 cursor-pointer">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-2">
              <UploadCloud className="w-8 h-8" />
            </div>
            <div className="text-xl font-bold text-foreground">Click or drag file to upload</div>
            <p className="text-muted-foreground text-sm max-w-sm">
              Supports NACHA formatted files (.txt, .ach, .nacha, .csv). Maximum file size 50MB.
            </p>
            <Button className="mt-4 shadow-lg shadow-primary/20">Select File</Button>
          </div>
        )}
      </div>

      {/* Recent Files */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold">Recent Uploads</h3>
        <div className="glass-card rounded-xl overflow-hidden">
          {isLoadingFiles ? (
            <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" /></div>
          ) : files?.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No files uploaded yet.</div>
          ) : (
            <div className="divide-y divide-border/50">
              {files?.map((file: any) => (
                <div key={file.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="bg-blue-100 text-blue-600 p-2 rounded-lg">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground">{file.filename}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Uploaded {format(new Date(file.uploadedAt), 'MMM d, h:mm a')}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total</p>
                      <p className="font-bold font-mono text-foreground">{file.totalTransactions}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Returns</p>
                      <p className="font-bold font-mono text-destructive">{file.errorTransactions}</p>
                    </div>
                    <div className="w-24">
                      {file.status === 'processed' ? (
                        <div className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium justify-end">
                          <CheckCircle2 className="w-4 h-4" /> Processed
                        </div>
                      ) : file.status === 'processing' ? (
                        <div className="flex items-center gap-1.5 text-amber-600 text-sm font-medium justify-end">
                          <Loader2 className="w-4 h-4 animate-spin" /> Processing
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-destructive text-sm font-medium justify-end">
                          <AlertCircle className="w-4 h-4" /> Failed
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
