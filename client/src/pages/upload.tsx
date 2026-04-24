import { useRef, useState } from "react";
import { format } from "date-fns";
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud } from "lucide-react";
import { useFiles, useUploadFile } from "@/hooks/use-ach";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function UploadPage() {
  const { data: files, isLoading: isLoadingFiles } = useFiles();
  const uploadMutation = useUploadFile();
  const { toast } = useToast();

  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const validExtensions = [".txt", ".csv", ".ach", ".nacha"];
    if (!validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))) {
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
          description: "File was added to the local frontend demo data.",
        });
      },
      onError: (err: Error) => {
        toast({
          variant: "destructive",
          title: "Upload Failed",
          description: err.message,
        });
      },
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
    <div className="mx-auto max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground sm:text-3xl">Upload ACH Return File</h1>
        <p className="mt-1 text-muted-foreground">Upload daily return files to add sample ACH repair cases to the frontend demo.</p>
      </div>

      <div
        className={`
          rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 sm:p-12
          ${isDragging ? "scale-[1.02] border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50 hover:bg-accent/50"}
          ${uploadMutation.isPending ? "pointer-events-none opacity-50" : ""}
        `}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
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
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <div className="text-lg font-semibold">Loading sample cases...</div>
            <p className="text-sm text-muted-foreground">Generating local demo transactions from the uploaded filename.</p>
          </div>
        ) : (
          <div className="flex cursor-pointer flex-col items-center justify-center space-y-4">
            <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UploadCloud className="h-8 w-8" />
            </div>
            <div className="text-lg font-bold text-foreground sm:text-xl">Click or drag file to upload</div>
            <p className="max-w-sm text-sm text-muted-foreground">
              Supports NACHA formatted files (.txt, .ach, .nacha, .csv). Maximum file size 50MB.
            </p>
            <Button className="mt-4 shadow-lg shadow-primary/20">Select File</Button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-bold">Recent Uploads</h3>
        <div className="glass-card overflow-hidden rounded-xl">
          {isLoadingFiles ? (
            <div className="p-8 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
            </div>
          ) : files?.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No files uploaded yet.</div>
          ) : (
            <div className="divide-y divide-border/50">
              {files?.map((file: any) => (
                <div key={file.id} className="flex flex-col gap-4 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{file.filename}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">Uploaded {format(new Date(file.uploadedAt), "MMM d, h:mm a")}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 sm:flex sm:items-center sm:gap-6">
                    <div className="text-right">
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total</p>
                      <p className="font-mono font-bold text-foreground">{file.totalTransactions}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Returns</p>
                      <p className="font-mono font-bold text-destructive">{file.errorTransactions}</p>
                    </div>
                    <div className="w-full sm:w-24">
                      {file.status === "processed" ? (
                        <div className="flex items-center justify-end gap-1.5 text-sm font-medium text-emerald-600">
                          <CheckCircle2 className="h-4 w-4" /> Processed
                        </div>
                      ) : file.status === "processing" ? (
                        <div className="flex items-center justify-end gap-1.5 text-sm font-medium text-amber-600">
                          <Loader2 className="h-4 w-4 animate-spin" /> Processing
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5 text-sm font-medium text-destructive">
                          <AlertCircle className="h-4 w-4" /> Failed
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
