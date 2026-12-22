# Browser runs

All runs used the registered development requests and the same catalog digest. The split, relative, copied and sum jobs were gpu-92549bf947b6, gpu-1613397832ee, gpu-04fcd721e663 and gpu-642e443f7b9c. Registration for sum first failed on the newer joint100 site because the 66-operation entry was absent. The final run read the historical manifest from nlu-demo at the parent of 84cdd33 in a separate working directory. Its digest matches all three earlier registration files. The asset digests and per-request logs are adjacent. No old model was restored on the website.
